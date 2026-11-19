import { dreamReading, selectDemo } from "./demo-responses";
import type { DreamLens } from "./symbolic-readings";

export type ChatMode = "astrologer" | "dream";

function pause(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const cancel = () => { clearTimeout(timer); reject(new DOMException("Stopped", "AbortError")); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", cancel); resolve(); }, ms);
    if (signal?.aborted) cancel();
    else signal?.addEventListener("abort", cancel, { once: true });
  });
}

/** POSTs to the astrologer endpoint and streams back plain-text deltas. */
export async function streamAstrologer(
  body: { mode: ChatMode; messages: { role: "user" | "assistant"; content: string }[]; context?: string; dreamLens?: DreamLens },
  onDelta: (text: string) => void,
  signal?: AbortSignal,
  live = false,
) {
  if (!live || import.meta.env["VITE_AI_LIVE"] !== "true") {
    const message = body.messages.filter((m) => m.role === "user").at(-1)?.content ?? "";
    const response = body.mode === "dream" ? dreamReading(message, body.dreamLens) : selectDemo(body.mode, message, body.context).text;
    await pause(240, signal);
    for (const character of response.match(/.{1,10}|\n/g) ?? []) {
      if (signal?.aborted) throw new DOMException("Stopped", "AbortError");
      onDelta(character);
      await pause(/[.!?]/.test(character) ? 65 : character === "\n" ? 35 : 5, signal);
    }
    return;
  }
  const res = await fetch("/api/astrologer", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });
  if (!res.ok || !res.body) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || "The astrologer could not answer right now.");
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    onDelta(dec.decode(value, { stream: true }));
  }
  const tail = dec.decode();
  if (tail) onDelta(tail);
}
