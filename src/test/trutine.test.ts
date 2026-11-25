import { it, expect } from "vitest";
import * as A from "astronomy-engine";
import { rectifyTrutine, trutineCandidates } from "@/lib/trutine";
import { angularDistance, norm } from "@/lib/astro";

it("Trutine: conception Moon lands on the rectified Ascendant/Descendant and natal Moon on conception angle within 1°", () => {
  const r = rectifyTrutine({ date: "1990-07-15", time: "14:30", lat: 40.71, lon: -74, tz: "America/New_York" });
  expect(r).not.toBeNull();
  if (!r) throw new Error("Expected a candidate");
  const cm = norm(A.EclipticGeoMoon(r.conception).lon);
  expect(Math.min(angularDistance(cm, r.asc), angularDistance(cm, norm(r.asc + 180)))).toBeLessThan(0.01);
  expect(r.error).toBeLessThan(1);
  expect(Math.abs(r.shiftMin)).toBeLessThanOrEqual(120);
});

it("returns distinct earlier and later candidates within the two-hour window", () => {
  const r = trutineCandidates({ date: "1990-07-15", time: "14:30", lat: 40.71, lon: -74, tz: "America/New_York" });
  expect(r.earlier).not.toBeNull();
  expect(r.later).not.toBeNull();
  if (!r.earlier || !r.later) throw new Error("Expected both directions");
  expect(r.earlier.shiftMin).toBeLessThan(0);
  expect(r.earlier.shiftMin).toBeGreaterThanOrEqual(-120);
  expect(r.later.shiftMin).toBeGreaterThan(0);
  expect(r.later.shiftMin).toBeLessThanOrEqual(120);
  expect(r.recorded?.shiftMin).toBe(0);
  for (const candidate of [r.earlier, r.later]) {
    const cm = norm(A.EclipticGeoMoon(candidate.conception).lon);
    expect(Math.min(angularDistance(cm, candidate.asc), angularDistance(cm, norm(candidate.asc + 180)))).toBeLessThan(0.01);
  }
});

it("keeps earlier and later dates correct when crossing midnight", () => {
  const b = { date: "1990-07-15", time: "00:00", lat: 40.71, lon: -74, tz: "America/New_York" };
  const r = trutineCandidates(b, 1);
  expect(r.earlier?.date).toBe("1990-07-14");
  expect(r.earlier?.time).toBe("23:59");
  expect(r.later?.date).toBe("1990-07-15");
  expect(r.later?.time).toBe("00:01");
});
