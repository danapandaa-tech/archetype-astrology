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

  it("keeps live disabled unless the discreet flag explicitly enables it", async () => {
    vi.stubEnv("VITE_AI_LIVE", "false");
    vi.useFakeTimers();
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const pending = streamAstrologer({ mode: "dream", messages: [{ role: "user", content: "water" }] }, () => {}, undefined, true);
    await vi.runAllTimersAsync();
    await pending;
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("uses the existing endpoint only after explicit live opt-in with the flag", async () => {
    vi.stubEnv("VITE_AI_LIVE", "true");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("A live reflection"));
    let output = "";
    await streamAstrologer({ mode: "astrologer", messages: [{ role: "user", content: "Chiron" }] }, (text) => { output += text; }, undefined, true);
    expect(fetchSpy).toHaveBeenCalledWith("/api/astrologer", expect.objectContaining({ method: "POST" }));
    expect(output).toBe("A live reflection");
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