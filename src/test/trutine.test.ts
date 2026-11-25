import { it, expect } from "vitest";
import * as A from "astronomy-engine";
import { rectifyTrutine } from "@/lib/trutine";
import { angularDistance, norm } from "@/lib/astro";

it("Trutine: conception Moon lands on the rectified Ascendant/Descendant and natal Moon on conception angle within 1°", () => {
  const r = rectifyTrutine({ date: "1990-07-15", time: "14:30", lat: 40.71, lon: -74, tz: "America/New_York" })!;
  const cm = norm(A.EclipticGeoMoon(r.conception).lon);
  expect(Math.min(angularDistance(cm, r.asc), angularDistance(cm, norm(r.asc + 180)))).toBeLessThan(0.01);
  expect(r.error).toBeLessThan(1);
  expect(Math.abs(r.shiftMin)).toBeLessThanOrEqual(120);
});
