import { streamResponse } from "@lovable.dev/ai-gateway";

/** Single model boundary: prompt assembly and plain-text transport stay with the route. */
export function streamAstrologerModel(instructions: string, input: { role: "user" | "assistant"; content: string }[]) {
  return streamResponse({ model: "openai/gpt-6-astra", instructions, input });
}