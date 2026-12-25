import { afterEach, expect, it, vi } from "vitest";
import { computeChart, fmtLon, type BirthData } from "@/lib/astro";
import { chatFacts, risingSigns } from "@/lib/chat-facts.server";
import { buildContext } from "@/lib/context";

const NOW = new Date("2026-12-25T07:00:00Z");
const QUESTION = "I was born 18 December 1979, aprox 7am, London UK. What are my Moon and Ascendant?";
const London = { results: [{ name: "London", admin1: "England", country: "United Kingdom", latitude: 51.50853, longitude: -0.12574, timezone: "Europe/London" }] };
const born: BirthData = { id: "a", name: "Ada", date: "1979-12-18", time: "07:00", place: "London", lat: 51.50853, lon: -0.12574, tz: "Europe/London", createdAt: 0 };
afterEach(() => vi.unstubAllGlobals());

it("adds the calendar and the typed chart when an old tab sends neither", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(London)));
  const old = "Today is Fri Dec 25 2026. Moon: Full Moon, 99% lit, in Cancer.\n\nBirth date typed in this chat: \"18 December 1979\" (1979-12-18). Placements calculated by the site from the date alone:\n- Sun: about 25° Sagittarius\nNot known from a date alone: Ascendant";
  const text = await chatFacts({ context: old, userMessages: [QUESTION], now: NOW });
  expect(text).toContain("in Cancer.\n\nSKY CALENDAR");
  expect(text).not.toContain("from the date alone");
  expect(text).toContain("The Moon is in Cancer until Fri 25 Dec 21:12");
  expect(text).toContain(`- Ascendant: ${fmtLon(computeChart(born).asc)}`);
  expect(risingSigns(text)).toContain("Calculated Ascendant: Sagittarius (born 1979-12-18)");
});

it("does not repeat the calendar for a tab that sent one", async () => {
  const first = await chatFacts({ context: "Today.", userMessages: [], now: NOW });
  const again = await chatFacts({ context: first, userMessages: [], now: NOW });
  expect(again).toBe(first);
});

it("reads the rising sign of a saved chart, and does not calculate that chart twice", async () => {
  const text = await chatFacts({ context: buildContext(born), userMessages: ["born 18 December 1979"], savedBirth: { date: born.date, timeUnknown: false }, now: NOW });
  expect(text).not.toContain("typed in this chat");
  expect(risingSigns(text)).toContain("Sagittarius (born 1979-12-18)");
});

it("says plainly when no rising sign is known", async () => {
  const text = await chatFacts({ context: "Today.", userMessages: ["born 18 December 1979"], savedBirth: "nonsense", now: NOW });
  expect(risingSigns(text)).toContain("No Ascendant has been calculated");
  expect(risingSigns(buildContext({ ...born, timeUnknown: true }))).toContain("No Ascendant has been calculated");
});
