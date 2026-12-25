import { describe, expect, it } from "vitest";
import { computeChart, fmtLon, SIGNS, transitAspects, type BirthData } from "@/lib/astro";
import { buildContext } from "@/lib/context";
import { skyCalendar } from "@/lib/sky-calendar";
import { relationshipReading } from "@/lib/symbolic-readings";
import { findBirthDates, findBirths, typedBirthContext } from "@/lib/typed-birth-date";

const NOW = new Date("2026-12-25T12:00:00Z");
const dates = (text: string) => findBirthDates(text, NOW).map((f) => ("date" in f ? f.date : f.problem));
const born: BirthData = { id: "x", name: "Test", date: "1990-04-15", time: "12:00", place: "London", lat: 51.5, lon: -0.13, tz: "Europe/London", createdAt: 0 };

const PLACES = [
  { name: "London, England, United Kingdom", lat: 51.51, lon: -0.13, tz: "Europe/London" },
  { name: "London, Ontario, Canada", lat: 42.98, lon: -81.23, tz: "America/Toronto" },
  { name: "Timișoara, Timiș County, Romania", lat: 45.75, lon: 21.23, tz: "Europe/Bucharest" },
  { name: "Paris, Île-de-France Region, France", lat: 48.85, lon: 2.35, tz: "Europe/Paris" },
  { name: "Rio de Janeiro, Rio de Janeiro, Brazil", lat: -22.9, lon: -43.2, tz: "America/Sao_Paulo" },
];
const plain = (x: string) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const search = async (q: string) => PLACES.filter((x) => plain(x.name).startsWith(plain(q)));
const read = (...messages: string[]) => findBirths(messages, NOW).map((b) => [b.time, Boolean(b.approx), b.places[0]]);
const text = (...messages: string[]) => typedBirthContext(messages, { now: NOW, search });

describe("birth time and place typed in the chat", () => {
  it.each([
    ["I was born on 29 April 1973 at 6:00 am in Timisoara, Romania", ["06:00", false, "Timisoara, Romania"]],
    ["born 18 December 1977, approx 7am, London", ["07:00", true, "London"]],
    ["born 18 Dec 1977 aprox 7 am in London UK", ["07:00", true, "London UK"]],
    ["born in london on 18 dec 1977 around 7.30pm", ["19:30", true, "london"]],
    ["dob: 18/12/1977\ntime: 19:45\nplace: Rio de Janeiro", ["19:45", false, "Rio de Janeiro"]],
    ["My partner was born 18 Dec 1977 at 7 in the evening in Paris and loves art", ["19:00", false, "Paris"]],
    ["born 18 Dec 1977 at midnight in London, what is my ascendant?", ["00:00", false, "London"]],
    ["born 18 Dec 1977 at 12:15 am in London", ["00:15", false, "London"]],
    ["born 18 Dec 1977", [undefined, false, undefined]],
    ["I was born 18 Dec 1977 with the Moon in Leo", [undefined, false, undefined]],
    ["I was born 18 Dec 1977. Should I launch at 9am in Paris?", [undefined, false, undefined]],
  ])("reads %j", (message, expected) => expect(read(message)).toEqual([expected]));

  it("joins details given over several messages, and takes corrections", () => {
    expect(read("born 18 Dec 1977", "about 7am", "London, UK")).toEqual([["07:00", true, "London, UK"]]);
    expect(read("born 18 Dec 1977 at 7am in Paris", "Sorry, born in London")).toEqual([["07:00", false, "London"]]);
    expect(read("born 18 Dec 1977 at 7am in London", "Thanks", "Career", "What about a launch at 9am in Paris?")).toEqual([["07:00", false, "London"]]);
  });

  it("keeps two people apart", () => {
    expect(read("I was born 5 May 1980 at 7am in London and my partner was born 6 June 1981 at 8pm in Paris")).toEqual([["07:00", false, "London"], ["20:00", false, "Paris"]]);
  });

  it("calculates the same chart as the Chart page", async () => {
    const result = await text("born 29 April 1973 at 6am in Timisoara, Romania");
    const chart = computeChart({ date: "1973-04-29", time: "06:00", lat: 45.75, lon: 21.23, tz: "Europe/Bucharest" });
    expect(result).toContain(`- Ascendant: ${fmtLon(chart.asc)}`);
    expect(result).toContain(`- Moon: ${fmtLon(chart.positions[1]!.lon)}, house ${chart.positions[1]!.house}`);
    expect(result).toContain("matched to Timișoara, Timiș County, Romania");
    expect(result).not.toContain("approximate");
  });

  it("says how far an approximate time can move the Ascendant", async () => {
    expect(await text("born 18 Dec 1977 approx 7am in London")).toMatch(/birth time is approximate.*Ascendant is in [A-Z][a-z]+( or [A-Z][a-z]+)* and the Moon in [A-Z]/);
  });

  it("uses the country, however it is written", async () => {
    expect(await text("born 18 Dec 1977 at 7am in London, Canada")).toContain("matched to London, Ontario");
    expect(await text("she was born 18 Dec 1977 at 7am in London, loves art")).toContain("matched to London, England");
    expect(await text("born 18 Dec 1977 at 7am in London UK")).toContain("matched to London, England");
  });

  it("asks for what is missing instead of guessing", async () => {
    expect(await text("born 18 Dec 1977 at 7am")).toMatch(/time 07:00[\s\S]*Ask for the birth town and country/);
    expect(await text("born 18 Dec 1977 at 7am in Qwertyville")).toContain("was not recognised");
    expect(await text("born 18 Dec 1977 in London")).toMatch(/birth time unknown[\s\S]*Ask for the birth time/);
    const down = await typedBirthContext(["born 18 Dec 1977 at 7am in London"], { now: NOW, search: () => Promise.reject(new Error("down")) });
    expect(down).toContain("search is unavailable");
    expect(down).toContain("- Sun: about");
  });
});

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

  it("gives signs that agree with the chart for every time and place on that date", async () => {
    for (const date of ["1973-04-29", "1990-04-15", "2000-01-01", "1985-10-23"]) {
      const text = await typedBirthContext([`born ${date}`], { now: NOW });
      for (const [tz, lat, lon] of [["Pacific/Kiritimati", 1.9, -157.4], ["Europe/London", 51.5, -0.1], ["Pacific/Pago_Pago", -14.3, -170.7]] as const)
        for (const time of ["00:00", "12:00", "23:59"])
          for (const p of computeChart({ date, time, tz, lat, lon }).positions)
            expect(text.split("\n").find((l) => l.startsWith(`- ${p.key}:`))).toContain(SIGNS[p.sign].name);
    }
  });

  it("states what a date cannot tell, and gives no Moon degree", async () => {
    const text = await typedBirthContext(["born 29 April 1973"], { now: NOW });
    expect(text).toContain("- Sun: about 8° Taurus");
    expect(text).toMatch(/- Moon: [A-Z][a-z]+( or [A-Z][a-z]+)?$/m);
    expect(text).toContain("Not known yet: Ascendant");
    expect(text).not.toMatch(/house \d/);
  });

  it("remembers a date from earlier in the chat, skips the saved chart's own, and fits the server's limit", async () => {
    expect(await typedBirthContext(["born 29 April 1973", "What about love?"], { now: NOW })).toContain("1973-04-29");
    expect(await typedBirthContext(["born 15 April 1990"], { saved: born, now: NOW })).toBe("");
    const both = await typedBirthContext(["born 5 May 1980 at 7am in London, partner born 6 June 1981 around 8pm in Paris"], { saved: born, now: NOW, search });
    expect(both.match(/Ascendant:/g)).toHaveLength(2);
    expect(buildContext(born, `${skyCalendar(NOW)}\n\n${both}`).length).toBeLessThan(14_000);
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
