import type { HouseSystem } from "./astro";
import { skyCalendar } from "./sky-calendar";
import { typedBirthContext } from "./typed-birth-date";

type Input = { context: string; userMessages: string[]; houseSystem?: unknown; savedBirth?: unknown; now?: Date };

/**
 * Adds the sky calendar and any chart typed in the chat to what the page sent. This runs on the
 * server, so a tab that was opened before an update still gets them.
 */
export async function chatFacts({ context, userMessages, houseSystem, savedBirth, now = new Date() }: Input) {
  // Tabs opened on the previous version calculated these themselves.
  const page = context.split(/\n\n(?=SKY CALENDAR,|Birth date typed in this chat:|The birth date "|Calculated by the site from birth details)/)[0]!;
  const saved = savedBirth as { date?: unknown; timeUnknown?: unknown } | undefined;
  const system: HouseSystem = houseSystem === "equal" ? "equal" : "placidus";
  const typed = await typedBirthContext(userMessages, {
    now,
    system,
    saved: typeof saved?.date === "string" ? { date: saved.date, timeUnknown: saved.timeUnknown === true } : null,
  });
  return [page, skyCalendar(now), typed].filter(Boolean).join("\n\n");
}

/** The last word before the model answers: which rising signs are known, if any. */
export function risingSigns(context: string) {
  const known: string[] = [];
  let whose = "";
  for (const line of context.split("\n")) {
    const chart = /^Natal chart of .*? — born (\S+)/.exec(line);
    if (chart) whose = chart[1]!;
    const asc = /^(?:- )?Ascendant: .*?([A-Z][a-z]+)\b/.exec(line);
    if (asc) known.push(`${asc[1]} (born ${whose})`);
  }
  return known.length
    ? `CHECK BEFORE ANSWERING. Calculated Ascendant: ${known.join("; ")}. Never give a different one.`
    : "CHECK BEFORE ANSWERING. No Ascendant has been calculated. Do not state one unless the person told you theirs. Say it needs a birth time and place.";
}
