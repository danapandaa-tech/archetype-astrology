import { findAspect, placementLabel, planetPositions, signsAcross, PLANETS } from "./astro";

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

type Found = { typed: string; date: string } | { typed: string; problem: "impossible" | "ambiguous" };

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
    const month = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
    let y: number, m: number, d: number;
    if (g[1]) [d, m, y] = [Number(g[1]), month(g[2]!), Number(g[3])];
    else if (g[4]) [m, d, y] = [month(g[4]), Number(g[5]), Number(g[6])];
    else if (g[7]) [y, m, d] = [Number(g[7]), Number(g[8]), Number(g[9])];
    else {
      [d, m, y] = [Number(g[10]), Number(g[12]), Number(g[13])];
      // Dots mean day first. With slashes or dashes, 04/05 could be either order.
      if (g[11] !== "." && d <= 12 && m <= 12 && d !== m) return [{ typed, problem: "ambiguous" }];
      if (m > 12) [d, m] = [m, d];
    }
    const date = iso(y, m, d);
    if (!date) return [{ typed, problem: "impossible" }];
    // The Chiron table starts in 1900, and nobody is born in the future.
    return y >= 1900 && Date.parse(date) <= now.getTime() ? [{ typed, date }] : [];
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

/** Calculated placements for birth dates typed in the chat, or an empty string when there are none. */
export function typedBirthContext(userMessages: string[], savedDate?: string, now = new Date()) {
  const found = new Map<string, Found>();
  for (const message of userMessages)
    for (const item of findBirthDates(message, now)) {
      const id = "date" in item ? item.date : item.typed;
      found.delete(id);
      found.set(id, item);
    }
  return [...found.values()]
    .filter((item) => !("date" in item) || item.date !== savedDate)
    .slice(-MAX_DATES)
    .map((item) => {
      if ("problem" in item)
        return item.problem === "ambiguous"
          ? `The birth date "${item.typed}" typed in this chat could be day first or month first. No placements were calculated. Ask them to write the month as a word.`
          : `The birth date "${item.typed}" typed in this chat is not a real date. No placements were calculated. Ask them to check it.`;
      return `Birth date typed in this chat: "${item.typed}" (${item.date}). Placements calculated by the site from the date alone:\n${describeDate(item.date)}\nNot known from a date alone: Ascendant, Midheaven, houses, Moon degree and Moon aspects. "X or Y" means the sign depends on the birth time and place.`;
    })
    .join("\n\n");
}
