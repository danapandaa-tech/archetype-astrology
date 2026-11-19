import { type HouseSystem, chartSummary, computeChart, lunarPhase, transitAspects, fmtLon, type BirthData } from "./astro";

export function buildContext(b: BirthData | null, extra?: string, system: HouseSystem = "placidus") {
  const now = new Date();
  const m = lunarPhase(now);
  const parts = [`Today is ${now.toDateString()}. Moon: ${m.phase.name}, ${Math.round(m.illum * 100)}% lit, in ${m.moonSign.name}.`];
  if (b) {
    const c = computeChart(b, system);
    parts.push(chartSummary(b, c));
    const relationshipKeys = ["Venus", "Moon", "Mars", "Chiron"];
    const relationshipAspects = c.aspects.filter((a) => relationshipKeys.includes(a.a) || relationshipKeys.includes(a.b));
    parts.push("Relationship aspects:\n" + (relationshipAspects.map((a) => `${a.a} ${a.type} ${a.b} (orb ${a.orb.toFixed(1)}°)`).join("; ") || "None within the configured orbs."));
    const t = transitAspects(c, now);
    parts.push("Current transit positions: " + t.transits.map((p) => `${p.key} ${fmtLon(p.lon)}${p.retro && p.key !== "North Node" ? " Rx" : ""}`).join("; "));
    parts.push("Active transits to natal: " + t.aspects.slice(0, 12).map((a) => `transit ${a.transit.key} ${a.type} natal ${a.natal} (${a.orb.toFixed(1)}°)`).join("; "));
  }
  if (extra) parts.push(extra);
  return parts.join("\n\n");
}
