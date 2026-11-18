import { describe, expect, it } from "vitest";
import { computeChart, findAspect, zonedToUtc } from "@/lib/astro";

describe("aspects and orbs", () => {
  it("detects a trine within the 7° orb", () => {
    expect(findAspect(10, 135)?.type).toBe("Trine");
  });
  it("rejects a trine beyond the 7° orb", () => {
    expect(findAspect(10, 138)).toBeNull();
  });
  it("detects a conjunction across 0° Aries", () => {
    expect(findAspect(358, 4)?.type).toBe("Conjunction");
  });
  it("allows an 8° orb for oppositions", () => {
    expect(findAspect(0, 172)?.type).toBe("Opposition");
  });
});

describe("chart engine", () => {
  it("converts local New York time to UTC", () => {
    expect(zonedToUtc("2000-01-01", "12:00", "America/New_York").toISOString()).toBe("2000-01-01T17:00:00.000Z");
  });
  it("places the Sun in Capricorn on 1 Jan 2000", () => {
    const c = computeChart({ date: "2000-01-01", time: "12:00", lat: 51.5, lon: -0.12, tz: "Europe/London" });
    const sun = c.positions.find((p) => p.key === "Sun")!;
    expect(sun.sign).toBe(9);
    expect(Math.round(sun.deg)).toBe(10);
  });
  it("puts Chiron in Sagittarius on 1 Jan 2000", () => {
    const c = computeChart({ date: "2000-01-01", time: "12:00", lat: 51.5, lon: -0.12, tz: "Europe/London" });
    expect(c.positions.find((p) => p.key === "Chiron")!.sign).toBe(8);
  });
});
