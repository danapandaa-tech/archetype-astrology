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

describe("house systems and Chiron precision", () => {
  const b = { date: "1990-07-15", time: "14:30", lat: 40.7128, lon: -74.006, tz: "America/New_York" };
  it("Placidus cusp 1 equals the Ascendant and cusp 10 the Midheaven", () => {
    const c = computeChart(b, "placidus");
    expect(c.houses[0]).toBeCloseTo(c.asc, 6);
    expect(c.houses[9]).toBeCloseTo(c.mc, 6);
  });
  it("Placidus cusps differ from Equal cusps at mid latitudes", () => {
    const p = computeChart(b, "placidus"), e = computeChart(b, "equal");
    expect(Math.abs(p.houses[1] - e.houses[1])).toBeGreaterThan(1);
  });
  it("falls back to Equal House above the polar circle", () => {
    expect(computeChart({ ...b, lat: 70 }, "placidus").houseFallback).toBe(true);
  });
  it("matches JPL for Chiron at 2018-04-17 (≈0°00′ Aries ingress) within 0.05°", () => {
    const c = computeChart({ date: "2018-04-17", time: "00:00", lat: 0, lon: 0, tz: "UTC" });
    const lon = c.positions.find((p) => p.key === "Chiron")!.lon;
    expect(Math.abs(lon - 359.9814)).toBeLessThan(0.05);
  });
});
