import { createFileRoute } from "@tanstack/react-router";
import { GatewayError } from "@lovable.dev/ai-gateway";

const BASE = `You are the Quantum Astrologer of "Archetype Astrology" — a wise, warm guide fluent in Jungian depth psychology, transpersonal and evolutionary astrology, and a poetic, metaphorical use of quantum language (superposition of potentials, the observer effect collapsing unconscious patterns into conscious awareness, entanglement, coherence). Be precise about astrology (signs, houses, aspects, orbs), emphasize Chiron (the Wounded Healer) and the transpersonal planets Uranus, Neptune and Pluto. Speak to the soul, not the ego; never fatalistic — always empower choice. Quantum language is metaphor, not physics claims. Use markdown with short sections; end with one reflective question or practice. Don't give medical, legal or financial advice.`;

const DREAM = `${BASE}\nYou are now interpreting a dream. Identify archetypal symbols (Shadow, Anima/Animus, Self, Persona, Trickster, Great Mother, Wise Old One, Wounded Healer), connect them to the dreamer's natal chart and current transits when provided, and offer an integration ritual. Structure: **Symbols**, **Archetypal Reading**, **Cosmic Weather**, **Integration**.`;

type Body = { mode?: "astrologer" | "dream"; messages?: { role: "user" | "assistant"; content: string }[]; context?: string };

export const Route = createFileRoute("/api/astrologer")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (import.meta.env["VITE_AI_LIVE"] !== "true") return new Response("Live AI is disabled for this demo.", { status: 403 });
        let body: Body;
        try { body = (await request.json()) as Body; } catch { return new Response("Invalid request", { status: 400 }); }
        const msgs = (body.messages ?? []).filter((m) => m && typeof m.content === "string" && m.content.trim()).slice(-24)
          .map((m) => ({ role: m.role === "assistant" ? ("assistant" as const) : ("user" as const), content: m.content.slice(0, 8000) }));
        if (!msgs.length) return new Response("No message", { status: 400 });
        const instructions = `${body.mode === "dream" ? DREAM : BASE}\n\n${body.context ? `CONTEXT (the user's saved data):\n${body.context.slice(0, 6000)}` : "The user has not saved a birth chart yet; gently invite them to create one when relevant."}`;
        try {
          const { streamAstrologerModel } = await import("@/lib/astrologer.server");
          const stream = await streamAstrologerModel(instructions, msgs);
          const enc = new TextEncoder();
          const out = new ReadableStream<Uint8Array>({
            async start(controller) {
              try {
                for await (const ev of stream) {
                  if (ev.type === "response.output_text.delta") controller.enqueue(enc.encode(ev.delta));
                }
              } catch (e) {
                console.error(e);
                controller.enqueue(enc.encode("\n\n*The cosmic signal faded mid-sentence. Please try again.*"));
              }
              controller.close();
            },
          });
          return new Response(out, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-cache" } });
        } catch (e) {
          console.error(e);
          const status = e instanceof GatewayError && e.httpStatus === 429 ? 429 : e instanceof GatewayError && e.httpStatus === 402 ? 402 : 500;
          const msg = status === 429 ? "The stars are busy — please wait a moment and try again." : status === 402 ? "AI credits are exhausted for this workspace." : "The astrologer could not answer right now.";
          return new Response(msg, { status });
        }
      },
    },
  },
});
