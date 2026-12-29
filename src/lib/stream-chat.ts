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
export type ReadingResult = { source: ReadingSource; notice?: string; capped?: boolean; truncated?: boolean };

const CUT_SHORT = "\n\n*This reading was cut short. Please try again later.*";
const MIN_LIVE_CHARS = 40;
const COMPLETE_CITATION = /【\s*\d+(?:\s*,\s*\d+)*\s*】/g;
const PARTIAL_CITATION = /(【\s*\d*(?:\s*,\s*\d*)*\s*)$/;

/** Removes Adaption citation markers, holding a possible marker tail until the next chunk. */
export function createCitationStripper() {
  let tail = "";
  return {
    push(chunk: string) {
      let text = tail + chunk;
      const partial = PARTIAL_CITATION.exec(text);
      tail = partial?.[1] ?? "";
      if (partial) text = text.slice(0, partial.index);
      return text.replace(COMPLETE_CITATION, "");
    },
    finish() {
      tail = "";
    },
  };
}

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
  const citations = createCitationStripper();
  let received = "";
  let sawNewline = false;
  let truncated = false;
  const emit = (text: string) => {
    const clean = citations.push(text);
    if (!clean) return;
    received += clean;
    if (clean.includes("\n")) sawNewline = true;
    onDelta(clean, "live");
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      emit(dec.decode(value, { stream: true }));
    }
    emit(dec.decode());
  } catch (error) {
    if (signal?.aborted) throw error;
    truncated = true;
  }
  citations.finish();
  if (!truncated && !sawNewline && received.trim().length < MIN_LIVE_CHARS) truncated = true;
  if (truncated) onDelta(CUT_SHORT, "live");
  return truncated ? { source: "live", truncated: true } : { source: "live" };
}
