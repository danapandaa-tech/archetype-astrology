import { expect, it } from "vitest";
import { angularDistance, ASPECTS, planetPositions } from "@/lib/astro";
import { moonSigns, skyCalendar } from "@/lib/sky-calendar";

const NOW = new Date("2026-12-25T06:00:00Z");
const MIN = 60_000;
const at = (t: number) => planetPositions(new Date(t));
/** The Moon's distance from each exact major aspect, straight from the full calculation. */
const misses = (t: number) => {
  const [, moon, ...rest] = at(t);
  return [at(t)[0]!, ...rest.filter((p) => p.key !== "Chiron" && p.key !== "North Node")]
    .flatMap((p) => ASPECTS.map((a) => Math.abs(angularDistance(moon!.lon, p.lon) - a.angle)));
};

it("changes sign when the Moon does, without gaps, for the whole month", () => {
  const signs = moonSigns(NOW);
  expect(signs[0]!.sign).toBe("Cancer");
  expect(signs.at(-1)!.end).toBeGreaterThan(NOW.getTime() + 30 * 24 * 60 * MIN);
  signs.forEach((m, i) => {
    expect(at(m.end - 2 * MIN)[1]!.sign).not.toBe(at(m.end + 2 * MIN)[1]!.sign);
    if (i) expect(m.start).toBe(signs[i - 1]!.end);
  });
});

it("starts each void period at an exact aspect, with none after it", () => {
  for (const m of moonSigns(NOW)) {
    expect(Math.min(...misses(m.voidFrom))).toBeLessThan(0.03);
    // The Moon covers about 0.1 degrees in ten minutes, so an exact aspect could not slip between samples.
    for (let t = m.voidFrom + 15 * MIN; t < m.end - 10 * MIN; t += 10 * MIN) expect(Math.min(...misses(t))).toBeGreaterThan(0.04);
  }
});

it("matches a published void of course table to the minute or so", () => {
  // Cafe Astrology, December 2026, converted from Eastern Time to UTC: last aspect, then sign change.
  const table = [
    ["2026-12-07T09:07Z", "2026-12-07T15:06Z"], ["2026-12-09T21:06Z", "2026-12-10T03:08Z"], ["2026-12-10T19:12Z", "2026-12-12T16:05Z"],
    ["2026-12-17T05:42Z", "2026-12-17T14:34Z"], ["2026-12-25T00:09Z", "2026-12-25T21:12Z"], ["2026-12-27T16:38Z", "2026-12-27T22:13Z"], ["2026-12-29T10:17Z", "2026-12-30T02:26Z"],
  ].map((row) => row.map((x) => Date.parse(x)));
  const signs = moonSigns(new Date("2026-12-07T00:00Z"), 25);
  for (const [last, end] of table) {
    const m = signs.find((x) => Math.abs(x.end - end!) < 3 * MIN)!;
    expect(Math.abs(m.voidFrom - last!)).toBeLessThan(3 * MIN);
  }
});

it("puts the dates in words the model can quote", () => {
  const text = skyCalendar(NOW);
  expect(text).toContain("It is now Fri 25 Dec 06:00");
  expect(text).toContain("The Moon is in Cancer until Fri 25 Dec 21:");
  expect(text).toMatch(/\* Leo: Fri 25 Dec 21:\d\d to Sun 27 Dec 22:\d\d, void from/);
});
