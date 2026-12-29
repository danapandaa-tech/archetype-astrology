import { afterEach, describe, expect, it, vi } from "vitest";
import { ASTROLOGER_DEMOS, DREAM_DEMOS, selectDemo } from "@/lib/demo-responses";
import { streamAstrologer } from "@/lib/stream-chat";

afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe("zero-cost AI demos", () => {
  it("defaults to streaming locally without an API request", async () => {
    vi.useFakeTimers();
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    let output = "";
    const pending = streamAstrologer({ mode: "astrologer", messages: [{ role: "user", content: "Chiron" }] }, (text) => { output += text; });
    await vi.runAllTimersAsync();
    await pending;
    expect(output).toBe(selectDemo("astrologer", "Chiron").text);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("uses the endpoint after an explicit live opt-in and marks the text as live", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("A live reflection\n"));
    const delta = vi.fn();
    const result = await streamAstrologer({ mode: "astrologer", messages: [{ role: "user", content: "Chiron" }] }, delta, undefined, true);
    expect(fetchSpy).toHaveBeenCalledWith("/api/astrologer", expect.objectContaining({ method: "POST" }));
    expect(delta).toHaveBeenCalledWith("A live reflection\n", "live");
    expect(result).toEqual({ source: "live" });
  });

  it("strips live citation markers split across chunks", async () => {
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode("First【1"));
        controller.enqueue(encoder.encode("】 and second【1,2"));
        controller.enqueue(encoder.encode("】.\n"));
        controller.close();
      },
    });
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(body));
    const deltas: string[] = [];
    const result = await streamAstrologer({ mode: "astrologer", messages: [{ role: "user", content: "Chiron" }] }, (text) => { deltas.push(text); }, undefined, true);
    expect(deltas.join("")).toBe("First and second.\n");
    expect(deltas.every((text) => !text.includes("【"))).toBe(true);
    expect(result).toEqual({ source: "live" });
  });

  it("marks a short live stream that ends without a newline as truncated", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("Half a"));
    let output = "";
    const result = await streamAstrologer({ mode: "astrologer", messages: [{ role: "user", content: "Chiron" }] }, (text) => { output += text; }, undefined, true);
    expect(output).toBe("Half a\n\n*This reading was cut short. Please try again later.*");
    expect(result).toEqual({ source: "live", truncated: true });
  });

  it("marks a live stream as truncated when reading fails", async () => {
    let reads = 0;
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (reads++ === 0) controller.enqueue(encoder.encode("Half a"));
        else controller.error(new Error("gone"));
      },
    });
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(body));
    let output = "";
    const result = await streamAstrologer({ mode: "astrologer", messages: [{ role: "user", content: "Chiron" }] }, (text) => { output += text; }, undefined, true);
    expect(output).toBe("Half a\n\n*This reading was cut short. Please try again later.*");
    expect(result).toEqual({ source: "live", truncated: true });
  });

  it.each([[429, true], [503, false], [502, false], [403, false]])("falls back to the demo reading on HTTP %i and says why", async (status, capped) => {
    vi.useFakeTimers();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("A calm reason.", { status, headers: { "content-type": "text/plain; charset=utf-8" } }));
    let output = "";
    const pending = streamAstrologer({ mode: "astrologer", messages: [{ role: "user", content: "Chiron" }] }, (text, source) => { output += text; expect(source).toBe("demo"); }, undefined, true);
    await vi.runAllTimersAsync();
    expect(await pending).toEqual({ source: "demo", capped, notice: "A calm reason. This is a demo reading from our authored library." });
    expect(output).toBe(selectDemo("astrologer", "Chiron").text);
  });

  it("stops demo streaming on cancellation", async () => {
    const controller = new AbortController();
    controller.abort();
    const delta = vi.fn();
    await expect(streamAstrologer({ mode: "astrologer", messages: [] }, delta, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(delta).not.toHaveBeenCalled();
  });

  it("matches the closest symbol using whole words rather than substrings", () => {
    expect(selectDemo("dream", "A dark figure in a doorway at the threshold").key).toBe("Threshold");
    expect(selectDemo("astrologer", "What does Saturn mean?").key).toBe("Saturn");
    expect(selectDemo("astrologer", "My grandson is happy").key).toBe("General");
  });

  it("covers the twelve zodiac archetypes and each requested astrology topic", () => {
    for (const topic of ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces", "Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "Chiron", "Ascendant", "Midheaven", "Conjunction", "Square", "Opposition", "Trine"]) {
      expect(ASTROLOGER_DEMOS.find((entry) => entry.key === topic)).toBeDefined();
      expect(selectDemo("astrologer", topic).key).toBe(topic);
    }
  });

  it("covers all requested dream symbols and images", () => {
    for (const topic of ["Shadow", "Anima/Animus", "Self", "Persona", "Trickster", "Great Mother", "Wise Old One", "Wounded Healer", "Water", "House", "Threshold", "Snake", "Flying", "Falling", "Teeth", "Death", "Child", "Forest"]) {
      expect(DREAM_DEMOS.find((entry) => entry.key === topic)).toBeDefined();
    }
  });
});
