import { dreamReading, selectDemo } from "./demo-responses";
import type { DreamLens } from "./symbolic-readings";
import type { HouseSystem } from "./astro";
import { ownerHeaders } from "./owner-access";

export type ChatMode = "astrologer" | "dream";

function pause(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const cancel = () => { clearTimeout(timer); reject(new DOMException("Stopped", "AbortError")); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", cancel); resolve(); }, ms);
    if (signal?.aborted) cancel();
    else signal?.addEventListener("abort", cancel, { once: true });
  });
}

export type ReadingBody = { mode: ChatMode; messages: { role: "user" | "assistant"; content: string }[]; context?: string; dreamLens?: DreamLens; houseSystem?: HouseSystem; savedBirth?: { date: string; timeUnknown: boolean } };
/** Where the text came from. `notice` explains why a live request got a demo reading. */
export type ReadingSource = "live" | "demo";
export type ReadingResult = { source: ReadingSource; notice?: string; capped?: boolean };

async function streamDemo(body: ReadingBody, onDelta: (text: string, source: ReadingSource) => void, signal?: AbortSignal) {
  const message = body.messages.filter((m) => m.role === "user").at(-1)?.content ?? "";
  const response = body.mode === "dream" ? dreamReading(message, body.dreamLens) : selectDemo(body.mode, message, body.context).text;
  await pause(240, signal);
  for (const character of response.match(/.{1,10}|\n/g) ?? []) {
    if (signal?.aborted) throw new DOMException("Stopped", "AbortError");
    onDelta(character, "demo");
    await pause(/[.!?]/.test(character) ? 65 : character === "\n" ? 35 : 5, signal);
  }
}

/** Streams a reading. A live request that is capped or unavailable gets the demo reading instead. */
export async function streamAstrologer(
  body: ReadingBody,
  onDelta: (text: string, source: ReadingSource) => void,
  signal?: AbortSignal,
  live = false,
): Promise<ReadingResult> {
  if (!live) {
    await streamDemo(body, onDelta, signal);
    return { source: "demo" };
  }
  const res = await fetch("/api/astrologer", { method: "POST", headers: { "content-type": "application/json", ...ownerHeaders() }, body: JSON.stringify(body), signal });
  if (!res.ok || !res.body) {
    const fromUs = res.headers.get("content-type")?.startsWith("text/plain");
    const message = (fromUs && (await res.text().catch(() => ""))) || "The live model could not answer just now.";
    if (res.status !== 429 && res.status !== 403 && res.status < 500) throw new Error(message);
    await streamDemo(body, onDelta, signal);
    return { source: "demo", notice: `${message} This is a demo reading from our authored library.`, capped: res.status === 429 };
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    onDelta(dec.decode(value, { stream: true }), "live");
  }
  const tail = dec.decode();
  if (tail) onDelta(tail, "live");
  return { source: "live" };
}
