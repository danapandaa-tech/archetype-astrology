export type ChatMode = "astrologer" | "dream";

/** POSTs to the astrologer endpoint and streams back plain-text deltas. */
export async function streamAstrologer(
  body: { mode: ChatMode; messages: { role: "user" | "assistant"; content: string }[]; context?: string },
  onDelta: (text: string) => void,
  signal?: AbortSignal,
) {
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
}
