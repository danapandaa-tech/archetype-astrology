// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { account, auth } from "../lib/account.server";

const sql = vi.hoisted(() => vi.fn());
vi.mock("@neondatabase/serverless", () => ({ neon: () => sql }));

const origin = "https://archetype.indigos.uk";
const url = origin + "/api/astrologer";
function setup() {
  vi.stubEnv("DATABASE_URL", "test");
  vi.stubEnv("AUTH_ORIGIN", origin);
  vi.stubEnv("GOOGLE_CLIENT_ID", "client");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  sql.mockReset();
});

it("rejects guests, mismatched OAuth state and cross-origin logout", async () => {
  setup();
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  expect(await account(new Request(url))).toBeNull();
  expect((await auth(new Request(url + "?code=x&state=y", { headers: { cookie: "__Host-aa-flow=a.b.dreams" } }))).status).toBe(400);
  expect((await auth(new Request(url + "?logout", { method: "POST", headers: { origin: "https://example.org" } }))).status).toBe(400);
  expect(fetcher).not.toHaveBeenCalled();
  expect(sql).not.toHaveBeenCalled();
});

it("exchanges a code for a session and returns to Dreams", async () => {
  setup();
  const first = await auth(new Request(url + "?login&from=dreams"));
  const params = new URL(first.headers.get("location")!).searchParams;
  expect(params.get("code_challenge_method")).toBe("S256");
  const cookie = first.headers.get("set-cookie")!.split(";")[0]!;
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ access_token: "example" }))
    .mockResolvedValueOnce(Response.json({ sub: "subject" })));
  const result = await auth(new Request(url + "?code=ok&state=" + params.get("state"), { headers: { cookie } }));
  expect(result.headers.get("location")).toBe("/dreams");
  expect(result.headers.get("set-cookie")).toContain("HttpOnly; Secure; SameSite=Lax");
  const token = result.headers.get("set-cookie")!.match(/__Host-aa-session=([\w-]+)/)![1]!;
  const req = new Request(url, { headers: { cookie: "__Host-aa-session=" + token } });
  sql.mockResolvedValueOnce([{ member: "account" }]);
  expect(await account(req)).toBe("account");
  expect(JSON.stringify(sql.mock.calls)).not.toContain(token);
  expect((await auth(new Request(url + "?logout", { method: "POST", headers: { origin, cookie: req.headers.get("cookie")! } }))).headers.get("set-cookie")).toContain("Max-Age=0");
});

it("rejects malformed configuration and sessions on another host", async () => {
  setup();
  const cookie = "__Host-aa-session=" + "a".repeat(43);
  expect(await account(new Request("https://example.org", { headers: { cookie } }))).toBeNull();
  vi.stubEnv("AUTH_ORIGIN", "https://");
  expect(await account(new Request(url, { headers: { cookie } }))).toBeNull();
  expect(sql).not.toHaveBeenCalled();
});
