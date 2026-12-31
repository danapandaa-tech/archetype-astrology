import { expect, it } from "vitest";
import { computeChart, eclLon, houseOf, norm, yearAhead } from "../lib/astro";

const birth = {
  date: "1988-03-14",
  time: "09:20",
  lat: 38.7167,
  lon: -9.1333,
  tz: "Europe/Lisbon",
};
const now = new Date("2026-12-30T00:00Z");

it.each(["equal", "placidus"] as const)(
  "uses %s natal cusps and actual solar quarters",
  (system) => {
    const natal = computeChart(birth, system);
    const r = yearAhead(natal, now)!;
    expect(r.date.toISOString().slice(0, 16)).toBe("2027-03-14T20:04");
    expect(r.moon.name).toBe("Gemini");
    expect(r.house).toBe(houseOf(eclLon("Moon", r.date), natal.houses));
    const sun = eclLon("Sun", new Date(natal.utc));
    expect(eclLon("Sun", r.date)).toBeCloseTo(sun, 4);
    r.quarters.forEach((d, i) => {
      expect(norm(eclLon("Sun", d!) - sun)).toBeCloseTo(90 * (i + 1), 4);
    });
  },
);

it("skips unknown times and rolls past a leap-day anniversary", () => {
  expect(yearAhead(computeChart({ ...birth, timeUnknown: true }), now)).toBeNull();
  const chart = computeChart({ ...birth, date: "1992-02-29" });
  const r = yearAhead(chart, now)!;
  expect(yearAhead(chart, r.date)?.date.getUTCFullYear()).toBe(2028);
});
