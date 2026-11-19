export const MOON_GROUPS = [
  { id: "new", label: "🌑 New Moon", note: "Seeds and intentions planted in the dark." },
  { id: "waxing", label: "🌒 Waxing", note: "What was growing, gathering, reaching." },
  { id: "full", label: "🌕 Full Moon", note: "What came to light and was illuminated." },
  { id: "waning", label: "🌘 Waning", note: "What you were releasing and integrating." },
] as const;
export function phaseGroup(phase: string): (typeof MOON_GROUPS)[number]["id"] {
  const p = phase.toLowerCase();
  if (p.includes("new")) return "new";
  if (p.includes("full")) return "full";
  if (p.includes("waxing") || p.includes("first quarter")) return "waxing";
  return "waning";
}

