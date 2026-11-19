import { describe, expect, it } from "vitest";
import { retrieveDreamSymbols, selectDemo } from "@/lib/demo-responses";
import { keywordScore, relationshipReading, TRADITIONAL_SYMBOLS } from "@/lib/symbolic-readings";
import { buildContext } from "@/lib/context";
import { computeChart, fmtLon } from "@/lib/astro";

describe("symbolic retrieval", () => {
  it("retrieves every recognized image rather than only one winner", () => {
    expect(retrieveDreamSymbols('Dream "Night":\nA snake in a house beside the sea.').map(([key]) => key)).toEqual(["Water", "House", "Snake"]);
  });
  it("does not confuse titles or partial words with dream images", () => {
    expect(retrieveDreamSymbols('Dream "Snake":\nMy grandson was happy.')).toEqual([]);
    expect(keywordScore("a doorway", ["door"])).toBe(0);
  });
  it("provides a named source for every supported traditional symbol", () => {
    for (const [key] of retrieveDreamSymbols("shadow beloved circle mask fox mother teacher wound water house door snake flying falling teeth death child forest")) {
      expect(TRADITIONAL_SYMBOLS[key]?.source.startsWith("https://")).toBe(true);
    }
  });
});

describe("relationship questions", () => {
  it("routes the exact relationship starter to a dedicated topic", () => {
    expect(selectDemo("astrologer", "What shadow patterns does my chart reveal in relationships?").key).toBe("Relationships");
  });
  it("uses actual chart placements and selected house system in relationship context", () => {
    const birth = { id: "sample", name: "Sample", date: "1990-04-15", time: "12:00", place: "London", lat: 51.5074, lon: -0.1278, tz: "Europe/London", createdAt: 0 };
    const chart = computeChart(birth, "equal");
    const context = buildContext(birth, undefined, "equal");
    const reading = relationshipReading("relationships", context);
    for (const key of ["Venus", "Moon", "Mars", "Chiron"]) {
      const position = chart.positions.find((p) => p.key === key);
      if (!position) throw new Error(`Missing ${key}`);
      expect(reading.text.includes(`${key}: ${fmtLon(position.lon)}, house ${position.house}`)).toBe(true);
    }
    expect(context.includes("Equal houses")).toBe(true);
  });
});