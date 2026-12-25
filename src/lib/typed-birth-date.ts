import { chartSummary, computeChart, findAspect, placementLabel, planetPositions, signsAcross, transitAspects, PLANETS, SIGNS, type BirthData, type HouseSystem } from "./astro";
import { searchPlaces, type Place } from "./geo";
import { shiftLocal } from "./trutine";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const DATE = new RegExp(
  [
    `\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s-]+(?:of\\s+)?${MONTH},?[\\s-]+(\\d{4})\\b`, // 29 April 1973
    `\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, // April 29, 1973
    "\\b(\\d{4})[-/.](\\d{1,2})[-/.](\\d{1,2})\\b", // 1973-04-29
    "\\b(\\d{1,2})([-/.])(\\d{1,2})[-/.](\\d{4})\\b", // 29/04/1973
  ].join("|"),
  "gi",
);
const BIRTH_WORDS = /\b(born|birth\w*|b-?day|dob)\b|\bd\.o\.b\b/i;
const HOUR = 3_600_000;
/** Enough for a person and a partner, and small enough to leave room for a saved chart. */
const MAX_DATES = 2;

type Found = { typed: string; at: number } & ({ date: string } | { problem: "impossible" | "ambiguous" });
type Details = { time?: string; approx?: boolean; places: string[] };
export type Birth = Found & Details;

const iso = (y: number, m: number, d: number) => {
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date.toISOString().slice(0, 10) : null;
};

/** Birth dates in one chat message. Other dates, such as "transits on 3 March 2020", are left alone. */
export function findBirthDates(message: string, now = new Date()): Found[] {
  const rest = message.replace(DATE, " ").match(/[\p{L}]+/gu) ?? [];
  // Someone answering "when were you born?" often sends only the date.
  if (!BIRTH_WORDS.test(message) && rest.length > 3) return [];
  return [...message.matchAll(DATE)].flatMap((g): Found[] => {
    const typed = g[0];
    const at = g.index;
    const month = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
    let y: number, m: number, d: number;
    if (g[1]) [d, m, y] = [Number(g[1]), month(g[2]!), Number(g[3])];
    else if (g[4]) [m, d, y] = [month(g[4]), Number(g[5]), Number(g[6])];
    else if (g[7]) [y, m, d] = [Number(g[7]), Number(g[8]), Number(g[9])];
    else {
      [d, m, y] = [Number(g[10]), Number(g[12]), Number(g[13])];
      // Dots mean day first. With slashes or dashes, 04/05 could be either order.
      if (g[11] !== "." && d <= 12 && m <= 12 && d !== m) return [{ typed, at, problem: "ambiguous" }];
      if (m > 12) [d, m] = [m, d];
    }
    const date = iso(y, m, d);
    if (!date) return [{ typed, at, problem: "impossible" }];
    // The Chiron table starts in 1900, and nobody is born in the future.
    return y >= 1900 && Date.parse(date) <= now.getTime() ? [{ typed, at, date }] : [];
  });
}

/** What the date alone establishes, wherever and whenever on that date the birth took place. */
function describeDate(date: string) {
  const midnight = Date.parse(date);
  // The calendar day starts 14 hours before UTC in the far east and ends 12 hours after it in the far west.
  const moments = Array.from({ length: 11 }, (_, i) => new Date(midnight + (i * 5 - 14) * HOUR));
  const signs = signsAcross(moments);
  const all = moments.map((moment) => planetPositions(moment));
  const middle = all[5]!;
  const lines = middle.map((p, i) => {
    const retro = p.key !== "North Node" && all.every((positions) => positions[i]!.retro);
    return `- ${p.key}: ${placementLabel({ ...p, signs: signs.get(p.key)! })}${retro ? " (Rx)" : ""}`;
  });
  const points = PLANETS.map(({ key }, i) => ({ key, i })).filter(({ key }) => key !== "Moon" && key !== "North Node");
  const aspects = points
    .flatMap((a, n) => points.slice(n + 1).flatMap((b) => {
      const found = all.map((positions) => findAspect(positions[a.i]!.lon, positions[b.i]!.lon));
      const type = found[5]?.type;
      return type && found.every((f) => f?.type === type) ? [{ text: `${a.key} ${type} ${b.key}`, orb: found[5]!.orb }] : [];
    }))
    .sort((a, b) => a.orb - b.orb)
    .slice(0, 8);
  return `${lines.join("\n")}\nAspects that hold all day: ${aspects.map((a) => a.text).join("; ") || "none"}`;
}

const TIME = /\b(\d{1,2})(?:[:.](\d{2}))?\s*(?:ish\s*)?([ap])\.?m\b\.?|\b(\d{1,2}):(\d{2})(?:\s*(?:in the )?(morning|afternoon|evening|night))?\b|\b(\d{1,2})(?:\s*o['’]?clock)?\s*in the (morning|afternoon|evening)\b|\b(noon|midday|midnight)\b/gi;
const APPROX = /\b(?:approx\w*|aprox\w*|around|about|roughly|circa|maybe|probably|think|not sure|ish|or so)\b|\dish\b|~/i;

function readTime(text: string): Pick<Details, "time" | "approx"> {
  for (const g of text.matchAll(TIME)) {
    let hour = Number(g[1] ?? g[4] ?? g[7]);
    const minute = Number(g[2] ?? g[5] ?? 0);
    const part = (g[3] ?? g[6] ?? g[8] ?? "").toLowerCase();
    if (g[9]) hour = g[9].toLowerCase() === "midnight" ? 0 : 12;
    else if (part) {
      if (g[3] && (hour < 1 || hour > 12)) continue;
      if (part[0] === "a" && part !== "afternoon" || part === "morning") hour = hour === 12 ? 0 : hour;
      else if (hour < 12 && !(part === "night" && hour < 5)) hour += 12;
    }
    if (hour > 23 || minute > 59) continue;
    const near = text.slice(Math.max(0, g.index - 25), g.index + g[0].length + 20);
    return { time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`, ...(APPROX.test(near) ? { approx: true } : {}) };
  }
  return {};
}

const STOP = "and|at|on|in|my|mine|me|i|i'm|im|what|where|with|the|a|is|was|are|around|about|but|so|which|who|how|when|can|could|please|tell|am|approx\\w*|aprox\\w*|near|from|for|or|if|do|does|will|should|it|that|this|hospital|local|not|sure|think|maybe|born|partner|husband|wife|mother|mum|mom|father|dad|son|daughter|friend|sister|brother|he|she|they|we|his|her|their|our";
const CUT = new RegExp(`\\s+(?:${STOP})(?![\\p{L}]).*$`, "iu");
const STARTS_WITH_STOP = new RegExp(`^(?:${STOP})(?![\\p{L}])`, "iu");
/** Ordinary chat words that are also the names of towns somewhere. */
const NOT_PLACES = new RegExp(`^(?:${SIGNS.map((s) => s.name).join("|")}|${PLANETS.map((x) => x.key).join("|")}|hi|hello|hey|thanks?|thank you|yes|yep|no|nope|ok|okay|sure|great|love|career|money|work|business|family|health|home|life|future|purpose|healing|relationships?|transits?|general|detail|more|go on|continue|morning|afternoon|evening|night|spring|summer|autumn|winter|house|order|time|unknown|rising|ascendant)$`, "i");

/** Possible birth places, best first. Each is looked up before it is believed. */
function readPlaces(text: string) {
  const plain = text.replace(DATE, ";").replace(TIME, ";");
  const named = [...plain.matchAll(/\b(?:in|at|near|from)\s+([^;.?!\n]+)/giu)].flatMap((g) => [g[1]!, ...[...g[1]!.matchAll(/\bin\s+(.+)/giu)].map((x) => x[1]!)]);
  const bare = plain
    .replace(/\b(?:birth ?place|place of birth|place|city|town|birth ?time|time|date of birth|birth ?date|birth ?day|dob|date)\b\s*(?:is|was|[:=-])?/gi, ";")
    .split(/[;.?!\n]/);
  const tidy = (s: string) => s.replace(CUT, "").replace(/^[\s,:-]+|[\s,:-]+$/g, "").replace(/\s+/g, " ");
  const usable = (s: string) => /^\p{L}/u.test(s) && s.split(",")[0]!.split(" ").length <= 4 && s.length <= 60 && !STARTS_WITH_STOP.test(s) && !NOT_PLACES.test(s.split(",")[0]!);
  const bareParts = bare.map((s) => s.replace(/^[\s,:-]+|[\s,:-]+$/g, "")).filter((s) => tidy(s) === s.replace(/\s+/g, " "));
  const all = [...new Set([...named.map(tidy), ...bareParts].filter(usable))];
  return [...all.filter((s) => /^\p{Lu}/u.test(s)), ...all.filter((s) => !/^\p{Lu}/u.test(s))].slice(0, 3);
}

/** Drops questions, so "Should I launch at 9am in Paris?" is not read as birth details. */
const withoutQuestions = (text: string, keep: string) =>
  (text.match(/[^?!\n]+[?!\n]?/g) ?? [])
    .flatMap((line) => line.split(/(?<=[\p{L}\d]{2}\.)\s+(?=\p{Lu})/u))
    .filter((sentence) => !sentence.trimEnd().endsWith("?") || (keep && sentence.includes(keep)))
    .join("\n");

/** Birth dates in the visitor's messages, joined with the time and place given with them or just after. */
export function findBirths(userMessages: string[], now = new Date()): Birth[] {
  const births = new Map<string, Birth>();
  let last: string | undefined;
  const add = (id: string, birth: Birth, details: Details) => {
    births.delete(id);
    births.set(id, { ...birth, ...(details.time ? { time: details.time, approx: details.approx } : {}), places: details.places.length ? details.places : birth.places });
    last = id;
  };
  for (const message of userMessages) {
    const found = findBirthDates(message, now);
    found.forEach((item, i) => {
      const id = "date" in item ? item.date : item.typed;
      const text = withoutQuestions(message.slice(i ? item.at : 0, found[i + 1]?.at ?? message.length), item.typed);
      add(id, { ...item, places: [], ...pickDetails(births.get(id)) }, { ...readTime(text), places: readPlaces(text) });
    });
    const previous = last && births.get(last);
    if (found.length || !previous || message.match(DATE)) continue;
    const words = message.replace(TIME, " ").match(/[\p{L}]+/gu) ?? [];
    if (!BIRTH_WORDS.test(message) && (message.includes("?") || words.length > 8)) continue;
    const text = withoutQuestions(message, "");
    add(last!, previous, { ...readTime(text), places: readPlaces(text) });
  }
  return [...births.values()];
}
const pickDetails = (b?: Birth): Partial<Details> => (b ? { time: b.time, approx: b.approx, places: b.places } : {});

const plainName = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const COUNTRY: Record<string, string> = { uk: "united kingdom", "u.k": "united kingdom", "great britain": "united kingdom", usa: "united states", us: "united states", "u.s": "united states", america: "united states", uae: "united arab emirates", holland: "netherlands" };
const lookups = new Map<string, Promise<Place[]>>();

/** The first typed name that a place search confirms. Throws if the search cannot be reached. */
async function findPlace(names: string[], search: (q: string) => Promise<Place[]>) {
  const lookup = (q: string) => {
    if (search !== searchPlaces) return search(q);
    if (!lookups.has(q)) lookups.set(q, search(q).catch((error) => { lookups.delete(q); throw error; }));
    return lookups.get(q)!;
  };
  for (const typed of names) {
    const [first = "", ...after] = typed.split(",").map((x) => x.trim());
    // In "London, loves art" the second part is not a country: names beside a capitalised town have capitals too.
    const rest = /^\p{Lu}/u.test(first) ? after.filter((x) => /^\p{Lu}/u.test(x) || plainName(x) in COUNTRY) : after;
    const words = first.split(" ");
    // "London UK" is written without a comma, so also try the last word as the country.
    const tries: [string, string[]][] = [[first, rest], ...(words.length > 1 ? [[words.slice(0, -1).join(" "), [words.at(-1)!, ...rest]] as [string, string[]]] : [])];
    for (const [town, where] of tries) {
      const hits = (await lookup(town)).filter((r) => plainName(r.name.split(",")[0]!) === plainName(town));
      const wanted = where.map((w) => COUNTRY[plainName(w)] ?? plainName(w)).filter(Boolean);
      const hit = hits.find((r) => wanted.every((w) => plainName(r.name).includes(w)));
      if (hit) return hit;
    }
  }
  return null;
}

/** How far the Ascendant and Moon can move if an approximate time is half an hour out. */
function describeApprox(b: BirthData, system: HouseSystem) {
  const charts = [-30, -15, 0, 15, 30].map((min) => computeChart({ ...b, ...shiftLocal(b.date, b.time, min) }, system));
  const names = (signs: number[]) => [...new Set(signs)].map((sign) => SIGNS[sign]!.name).join(" or ");
  return `The birth time is approximate. Within 30 minutes either side, the Ascendant is in ${names(charts.map((c) => Math.floor(c.asc / 30)))} and the Moon in ${names(charts.map((c) => c.positions[1]!.sign))}. The Ascendant degree, Midheaven and houses can shift, so say they are approximate.`;
}

function describeWithPlace(birth: Birth & { date: string }, place: Place, system: HouseSystem, now: Date) {
  const b: BirthData = { id: "typed", name: "the person described in this chat", date: birth.date, time: birth.time ?? "12:00", place: place.name, lat: place.lat, lon: place.lon, tz: place.tz, createdAt: 0, ...(birth.time ? {} : { timeUnknown: true }) };
  const chart = computeChart(b, system);
  const transits = transitAspects(chart, now).aspects.slice(0, 8).map((a) => `transit ${a.transit.key} ${a.type} natal ${a.natal} (${a.orb.toFixed(1)}°)`).join("; ");
  // The dashes keep these lines apart from the saved chart's.
  const summary = chartSummary(b, chart).replace(/^(\w[\w ]*: )/gm, "- $1").replace("- Key aspects:", "Key aspects:");
  return [
    `Calculated by the site from birth details typed in this chat. The place was matched to ${place.name}: mention it once, so they can correct it.`,
    summary,
    `Active transits to this chart: ${transits || "none within 3°"}`,
    birth.time ? (birth.approx ? describeApprox(b, system) : "") : "Ask for the birth time, even an approximate one, for the Ascendant and houses. They can type it here.",
  ].filter(Boolean).join("\n");
}

type Options = { saved?: Pick<BirthData, "date" | "timeUnknown"> | null; system?: HouseSystem; now?: Date; search?: (q: string) => Promise<Place[]> };

/** Calculated placements for birth details typed in the chat, or an empty string when there are none. */
export async function typedBirthContext(userMessages: string[], { saved, system = "placidus", now = new Date(), search = searchPlaces }: Options = {}) {
  const births = findBirths(userMessages, now)
    .filter((b) => !("date" in b) || b.date !== saved?.date || (saved.timeUnknown && b.time))
    .slice(-MAX_DATES);
  const texts = await Promise.all(births.map(async (birth) => {
    if ("problem" in birth)
      return birth.problem === "ambiguous"
        ? `The birth date "${birth.typed}" typed in this chat could be day first or month first. No placements were calculated. Ask them to write the month as a word.`
        : `The birth date "${birth.typed}" typed in this chat is not a real date. No placements were calculated. Ask them to check it.`;
    let missing = `Ask for the ${birth.time ? "" : "birth time and "}birth town and country, which they can type here.`;
    if (birth.places.length) {
      try {
        const place = await findPlace(birth.places, search);
        if (place) return describeWithPlace(birth, place, system, now);
        missing = "The birth place was not recognised. Ask for the town and country, for example London, United Kingdom. They can type it here.";
      } catch {
        missing = "The place search is unavailable just now, so the birth place could not be used. Say so, and suggest trying again shortly.";
      }
    }
    return `Birth date typed in this chat: "${birth.typed}" (${birth.date})${birth.time ? `, time ${birth.time}` : ""}. Placements calculated by the site from the date alone:\n${describeDate(birth.date)}\nNot known yet: Ascendant, Midheaven, houses, Moon degree and Moon aspects. "X or Y" means the sign depends on the birth time and place. ${missing}`;
  }));
  return texts.join("\n\n");
}
