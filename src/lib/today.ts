import type { transitAspects } from "./astro";

type Hit = ReturnType<typeof transitAspects>["aspects"][number];
export const FOCUS = ["Chiron", "Sun", "Moon", "Ascendant"] as const;
const OUTER = new Set(["Uranus", "Neptune", "Pluto", "Chiron", "Saturn"]);

/** Most resonant transit to natal Chiron or the Big Three: tightest orb, outer planets and Chiron favoured. */
export function resonantTransit(aspects: Hit[]): Hit | null {
  const score = (a: Hit) => a.orb - (OUTER.has(a.transit.key) ? 1 : 0) - (a.natal === "Chiron" ? 0.5 : 0);
  const hits = aspects.filter((a) => (FOCUS as readonly string[]).includes(a.natal));
  return hits.sort((x, y) => score(x) - score(y))[0] ?? null;
}

const TARGET: Record<string, string> = {
  Chiron: "your sacred wound and the medicine it carries",
  Sun: "your conscious identity and sense of purpose",
  Moon: "your emotional body and the needs beneath your moods",
  Ascendant: "the way you meet the world and are first seen",
};
const VERB: Record<string, string> = {
  Conjunction: "fuses with", Sextile: "opens a doorway toward", Square: "presses against",
  Trine: "flows easily into", Opposition: "holds a mirror across from",
};
const QUESTION: Record<string, string> = {
  Chiron: "Where is an old ache asking to be tended rather than hidden today?",
  Sun: "What choice today would feel most like your own?",
  Moon: "What feeling wants your attention before it becomes a pattern?",
  Ascendant: "How do you want to show up in your first encounter today?",
};

export function dailyPrompt(a: Hit) {
  return {
    line: `Transit ${a.transit.key} ${VERB[a.type]} ${TARGET[a.natal]}.`,
    question: QUESTION[a.natal],
  };
}
