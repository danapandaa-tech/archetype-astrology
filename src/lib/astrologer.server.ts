const ENDPOINT = "https://api.prod.adaptionlabs.ai/api/v1/responses";
const DEFAULT_MODEL = "stack:gemma-4-31b-it-1";
export const MAX_OUTPUT_TOKENS = 600;
export const MODEL_TIMEOUT_MS = 45_000;

export type ModelMessage = { role: "user" | "assistant"; content: string };
type StreamEvent = {
  type?: string;
  delta?: unknown;
  message?: string;
  error?: { message?: string };
  response?: { error?: { message?: string } | null };
};

/** Yields the JSON payload of each server-sent event, however the bytes were split. */
async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<StreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let data: string[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      buffer += done ? `${decoder.decode()}\n\n` : decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const raw of lines) {
        const line = raw.replace(/\r$/, "");
        if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
        else if (line === "" && data.length) {
          const payload = data.join("\n");
          data = [];
          if (payload !== "[DONE]") yield JSON.parse(payload) as StreamEvent;
        }
      }
      if (done) return;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}

/** Single model boundary: streams text from astro-seer, our 31B-model astrology engine on Adaption (fine-tune in training). */
export async function* streamAstrologerModel(
  apiKey: string,
  instructions: string,
  input: ModelMessage[],
  signal?: AbortSignal,
): AsyncGenerator<string> {
  const timeout = AbortSignal.timeout(MODEL_TIMEOUT_MS);
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env["ADAPTION_MODEL"] || DEFAULT_MODEL,
      instructions,
      input,
      stream: true,
      max_output_tokens: MAX_OUTPUT_TOKENS,
      // Visitors share this stack: keep nothing between them, and run no billable tools.
      store: false,
      agentic_memory: false,
      self_improvement: false,
      tool_choice: "none",
    }),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok || !response.body) {
    const detail = await response.text().catch(() => "");
    throw new Error(`astro-seer returned HTTP ${response.status}: ${detail.slice(0, 300)}`);
  }
  for await (const event of readEvents(response.body)) {
    if (event.type === "response.output_text.delta") {
      if (typeof event.delta === "string" && event.delta) yield event.delta;
    } else if (event.type === "error" || event.type === "response.failed") {
      const detail = event.message ?? event.error?.message ?? event.response?.error?.message;
      throw new Error(`astro-seer failed: ${detail ?? "no detail given"}`);
    } else if (event.type === "response.incomplete") {
      yield "\n\n*This reading reached the demo length limit.*";
    }
  }
}
