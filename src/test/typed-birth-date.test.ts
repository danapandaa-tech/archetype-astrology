import { describe, expect, it } from "vitest";
import { computeChart, SIGNS, transitAspects, type BirthData } from "@/lib/astro";
import { buildContext } from "@/lib/context";
import { relationshipReading } from "@/lib/symbolic-readings";
import { findBirthDates, typedBirthContext } from "@/lib/typed-birth-date";

const NOW = new Date("2026-12-25T12:00:00Z");
const dates = (text: string) => findBirthDates(text, NOW).map((f) => ("date" in f ? f.date : f.problem));
const born: BirthData = { id: "x", name: "Test", date: "1990-04-15", time: "12:00", place: "London", lat: 51.5, lon: -0.13, tz: "Europe/London", createdAt: 0 };

describe("birth dates typed in the chat", () => {
  it.each([
    ["I was born on 29 April 1973", ["1973-04-29"]],
    ["born 29th of April, 1973 at 6am", ["1973-04-29"]],
    ["My birthday is April 29, 1973", ["1973-04-29"]],
    ["DOB 1973-04-29", ["1973-04-29"]],
    ["dob: 29/04/1973", ["1973-04-29"]],
    ["dob: 04/29/1973", ["1973-04-29"]],
    ["born 04.05.1973", ["1973-05-04"]],
    ["29 Apr 1973", ["1973-04-29"]],
    ["I was born 5 May 1980 and my partner was born 6 June 1981", ["1980-05-05", "1981-06-06"]],
    ["born 04/05/1973", ["ambiguous"]],
    ["born 31 February 1990", ["impossible"]],
  ])("reads %s", (text, expected) => expect(dates(text)).toEqual(expected));

  it.each(["What were the hardest transits on 3 March 2020 for me?", "What is my Chiron teaching me?", "She will be born 5 May 2030", "born 5 May 1850"])(
    "leaves alone: %s", (text) => expect(dates(text)).toEqual([]));

  it("gives signs that agree with the chart for every time and place on that date", () => {
    for (const date of ["1973-04-29", "1990-04-15", "2000-01-01", "1985-10-23"]) {
      const text = typedBirthContext([`born ${date}`], undefined, NOW);
      for (const [tz, lat, lon] of [["Pacific/Kiritimati", 1.9, -157.4], ["Europe/London", 51.5, -0.1], ["Pacific/Pago_Pago", -14.3, -170.7]] as const)
        for (const time of ["00:00", "12:00", "23:59"])
          for (const p of computeChart({ date, time, tz, lat, lon }).positions)
            expect(text.split("\n").find((l) => l.startsWith(`- ${p.key}:`))).toContain(SIGNS[p.sign].name);
    }
  });

  it("states what a date cannot tell, and gives no Moon degree", () => {
    const text = typedBirthContext(["born 29 April 1973"], undefined, NOW);
    expect(text).toContain("- Sun: about 8° Taurus");
    expect(text).toMatch(/- Moon: [A-Z][a-z]+( or [A-Z][a-z]+)?$/m);
    expect(text).toContain("Not known from a date alone: Ascendant");
    expect(text).not.toMatch(/house \d/);
  });

  it("remembers a date from earlier in the chat, skips the saved chart's own, and fits the server's limit", () => {
    expect(typedBirthContext(["born 29 April 1973", "What about love?"], undefined, NOW)).toContain("1973-04-29");
    expect(typedBirthContext(["born 15 April 1990"], born.date, NOW)).toBe("");
    const both = typedBirthContext(["born 5 May 1980, partner born 6 June 1981"], born.date, NOW);
    expect(buildContext(born, both).length).toBeLessThan(6000);
  });
});

describe("a chart without a birth time", () => {
  const unknown = { ...born, timeUnknown: true };
  it("leaves out everything that needs the time", () => {
    const chart = computeChart(unknown);
    expect(chart.houses).toEqual([]);
    expect(chart.positions.every((p) => p.house === undefined)).toBe(true);
    const points = [...chart.aspects.flatMap((a) => [a.a, a.b]), ...transitAspects(chart, NOW).aspects.map((a) => a.natal)];
    expect(points).not.toContain("Ascendant");
    expect(points).not.toContain("Moon");
    const text = buildContext(unknown);
    expect(text).toContain("birth time unknown");
    expect(text).not.toMatch(/^(Ascendant|Midheaven):/m);
    expect(text).not.toContain("12:00");
  });

  it("still gives the demo relationship reading its known placements", () => {
    const text = relationshipReading("love", buildContext(unknown)).text;
    expect(text).toContain("Venus: about");
    expect(text).not.toContain("No saved chart");
  });
});
