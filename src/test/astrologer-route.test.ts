import { afterEach, beforeEach, expect, it, vi } from "vitest";

const account = vi.hoisted(() => vi.fn());
vi.mock("@/lib/account.server", () => ({ account, auth: vi.fn(), config: () => null }));
const reserveReading = vi.hoisted(() => vi.fn());
vi.mock("@/lib/demo-limits.server", async (original) => ({
  ...(await original<typeof import("@/lib/demo-limits.server")>()),
  reserveReading,
}));

import { Route } from "@/routes/api/astrologer";

type Handler = (ctx: { request: Request }) => Promise<Response>;
const { GET, POST } = (Route.options as unknown as { server: { handlers: { GET: Handler; POST: Handler } } }).server.handlers;

const post = (body: unknown) =>
  POST({ request: new Request("http://localhost/api/astrologer", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) });
const ask = { mode: "astrologer", context: "Sun in Capricorn", messages: [{ role: "user", content: "What now?" }] };
const events = (...list: object[]) =>
  new Response(list.map((e) => `event: x\r\ndata: ${JSON.stringify(e)}\r\n\r\n`).join(""), { headers: { "content-type": "text/event-stream" } });
const delta = (text: string) => ({ type: "response.output_text.delta", delta: text });

let model: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.stubEnv("ADAPTION_API_KEY", "test-key");
  vi.stubEnv("ADAPTION_MODEL", "stack:test");
  vi.stubEnv("DATABASE_URL", "postgres://test");
  vi.spyOn(console, "error").mockImplementation(() => {});
  account.mockReset().mockResolvedValue("member");
  reserveReading.mockReset().mockResolvedValue({ ok: true });
  model = vi.fn();
  vi.stubGlobal("fetch", model);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("offers live readings only with both the key and the database", async () => {
  const live = async () => ((await (await GET({ request: new Request("http://localhost") })).json()) as { live: boolean }).live;
  expect(await live()).toBe(true);
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("DATABASE_URL_UNPOOLED", "");
  expect(await live()).toBe(false);
  vi.stubEnv("DATABASE_URL", "postgres://test");
  vi.stubEnv("ADAPTION_API_KEY", "");
  expect(await live()).toBe(false);
});

it.each(["OWNER_ACCESS_CODE", "OWNER_ACCESS_KEY"])("recognises the owner's code from %s without ever sending it back", async (name) => {
  const code = "a long öwner code 123";
  vi.stubEnv(name, code);
  const ask = async (sent?: string) => {
    const headers: Record<string, string> = sent ? { "x-owner-code": encodeURIComponent(sent) } : {};
    return (await GET({ request: new Request("http://localhost", { headers }) })).text();
  };
  expect(JSON.parse(await ask(code))).toEqual({ signedIn: true, loginEnabled: false, live: true, owner: true });
  expect(JSON.parse(await ask("a wrong owner code 123"))).toEqual({ signedIn: true, loginEnabled: false, live: true, owner: false });
  expect(JSON.parse(await ask())).toEqual({ signedIn: true, loginEnabled: false, live: true, owner: false });
});

it("refuses without a key, and does not count unusable requests", async () => {
  expect((await post({ messages: [] })).status).toBe(400);
  expect((await post(null)).status).toBe(400);
  vi.stubEnv("ADAPTION_API_KEY", "");
  expect((await post(ask)).status).toBe(403);
  expect(reserveReading).not.toHaveBeenCalled();
  expect(model).not.toHaveBeenCalled();
});

it.each(["visitor", "global", "owner"])("answers 429 at the %s cap without calling the model", async (reason) => {
  reserveReading.mockResolvedValue({ ok: false, reason });
  const res = await post(ask);
  expect(res.status).toBe(429);
  expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
  expect(await res.text()).toMatch(/midnight UTC/);
  expect(model).not.toHaveBeenCalled();
});

it("does not call the model when the count cannot be stored", async () => {
  reserveReading.mockRejectedValue(new Error("database down"));
  expect((await post(ask)).status).toBe(503);
  expect(model).not.toHaveBeenCalled();
});

it("streams the model's text, with the output cap, a timeout and the chart context", async () => {
  model.mockResolvedValue(events({ type: "response.created" }, delta("The sky "), delta("is calm."), { type: "response.completed" }));
  const res = await post(ask);
  expect(res.status).toBe(200);
  expect(await res.text()).toBe("The sky is calm.");
  const [url, init] = model.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("https://api.prod.adaptionlabs.ai/api/v1/responses");
  expect(init.signal).toBeInstanceOf(AbortSignal);
  const sent = JSON.parse(init.body as string);
  expect(sent).toMatchObject({ model: "stack:test", stream: true, max_output_tokens: 600, store: false, agentic_memory: false, tool_choice: "none" });
  expect(sent.instructions).toContain("Sun in Capricorn");
  expect(sent.instructions).toContain("SKY CALENDAR, calculated by the site");
  expect(sent.instructions).toContain("a markdown bullet for each on its own line");
  expect(sent.instructions).toMatch(/No Ascendant has been calculated[^\n]*$/);
  expect(sent.instructions).toContain("Never calculate, estimate or recall placements yourself");
  expect(sent.input).toEqual([{ role: "user", content: "What now?" }]);
});

it("keeps the newest history within the input budget, in alternating turns", async () => {
  model.mockResolvedValue(events(delta("ok")));
  const messages = [
    { role: "user", content: "a".repeat(8000) },
    { role: "assistant", content: "b".repeat(5000) },
    { role: "user", content: "first try" },
    { role: "user", content: "second try" },
  ];
  await post({ ...ask, messages });
  const sent = JSON.parse((model.mock.calls[0] as [string, RequestInit])[1].body as string);
  expect(sent.input).toEqual([{ role: "user", content: "first try\n\nsecond try" }]);
});

it.each([
  ["an HTTP error", () => new Response("no", { status: 500 })],
  ["a failed response", () => events({ type: "response.failed", response: { error: { message: "x" } } })],
  ["an empty response", () => events({ type: "response.completed" })],
])("answers 502 on %s, so the page can fall back", async (_name, reply) => {
  model.mockResolvedValue(reply());
  expect((await post(ask)).status).toBe(502);
});

it("says so when a reading breaks off or reaches the length limit", async () => {
  model.mockResolvedValueOnce(events(delta("Half a"), { type: "error", message: "gone" }));
  expect(await (await post(ask)).text()).toMatch(/^Half a\n\n\*This reading was cut short/);
  model.mockResolvedValueOnce(events(delta("Long"), { type: "response.incomplete" }));
  expect(await (await post(ask)).text()).toMatch(/^Long\n\n\*This reading reached the demo length limit/);
});

it.each(["dream", "astrologer"])("requires membership before charging %s", async mode => {
  account.mockResolvedValue(null);
  expect((await post({ ...ask, mode })).status).toBe(401);
  expect(reserveReading).not.toHaveBeenCalled();
  expect(model).not.toHaveBeenCalled();
  account.mockResolvedValue("member");
  reserveReading.mockResolvedValue({ ok: false, reason: "visitor" });
  expect((await post({ ...ask, mode })).status).toBe(429);
  expect(reserveReading).toHaveBeenCalledWith(expect.anything(), "test-key", "member");
  expect(model).not.toHaveBeenCalled();
});

it("rejects cross-origin submissions before reserving a reading", async () => {
  const request = new Request("https://archetype.indigos.uk/api/astrologer", {
    method: "POST", headers: { origin: "https://example.org", "content-type": "application/json" },
    body: JSON.stringify(ask),
  });
  expect((await POST({request})).status).toBe(403);
  expect(reserveReading).not.toHaveBeenCalled();
});
