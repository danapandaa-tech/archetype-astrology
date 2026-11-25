import * as A from "astronomy-engine";
import { angles, angularDistance, norm, zonedToUtc } from "./astro";

export type TrutineResult = { date: string; time: string; shiftMin: number; conception: Date; error: number; asc: number };
export type TrutineCandidates = { earlier: TrutineResult | null; later: TrutineResult | null; recorded: TrutineResult | null };

const moonLon = (d: Date) => norm(A.EclipticGeoMoon(d).lon);
const signed = (a: number, b: number) => ((a - b + 540) % 360) - 180;

/** Instant near birth − 273 days when the Moon reaches `target` longitude. */
function conceptionMoment(birth: Date, target: number): Date | null {
  const day = 86400000;
  let prevT = birth.getTime() - 287 * day, prev = signed(moonLon(new Date(prevT)), target);
  let best: Date | null = null;
  for (let t = prevT + day / 4; t <= birth.getTime() - 259 * day; t += day / 4) {
    const v = signed(moonLon(new Date(t)), target);
    if (prev < 0 && v >= 0) {
      let lo = prevT, hi = t;
      for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (signed(moonLon(new Date(m)), target) < 0) lo = m; else hi = m; }
      const c = new Date((lo + hi) / 2);
      if (!best || Math.abs(c.getTime() - (birth.getTime() - 273 * day)) < Math.abs(best.getTime() - (birth.getTime() - 273 * day))) best = c;
    }
    prev = v; prevT = t;
  }
  return best;
}

function shiftLocal(date: string, time: string, min: number) {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const x = new Date(Date.UTC(y, m - 1, d, hh, mm + min));
  const p = (n: number) => String(n).padStart(2, "0");
  return { date: `${x.getUTCFullYear()}-${p(x.getUTCMonth() + 1)}-${p(x.getUTCDate())}`, time: `${p(x.getUTCHours())}:${p(x.getUTCMinutes())}` };
}

/**
 * Simplified Trutine of Hermes: the Moon at conception falls on the natal Ascendant
 * (Moon above the horizon) or Descendant (below), and the natal Moon falls on the
 * conception Ascendant/Descendant. Searches each side independently; angular error
 * ranks candidates, with proximity only breaking equal-error ties. This is not
 * the full traditional gestation procedure or evidence of an actual conception date.
 */
export function trutineCandidates(b: { date: string; time: string; lat: number; lon: number; tz: string }, windowMin = 120): TrutineCandidates {
  const results: TrutineCandidates = { earlier: null, later: null, recorded: null };
  if (!Number.isInteger(windowMin) || windowMin < 0) return results;
  for (let s = -windowMin; s <= windowMin; s++) {
    const l = shiftLocal(b.date, b.time, s);
    const birth = zonedToUtc(l.date, l.time, b.tz);
    const { asc } = angles(birth, b.lat, b.lon);
    const moon = moonLon(birth);
    const above = norm(moon - asc) > 180;
    const c = conceptionMoment(birth, above ? asc : norm(asc + 180));
    if (!c) continue;
    const cAsc = angles(c, b.lat, b.lon).asc;
    const error = Math.min(angularDistance(moon, cAsc), angularDistance(moon, norm(cAsc + 180)));
    const side = s < 0 ? "earlier" : s > 0 ? "later" : "recorded";
    const best = results[side];
    if (!best || error < best.error || (error === best.error && Math.abs(s) < Math.abs(best.shiftMin))) {
      results[side] = { ...l, shiftMin: s, conception: c, error, asc };
    }
  }
  return results;
}

/** Single-result compatibility helper; the comparison UI uses both directions. */
export function rectifyTrutine(b: { date: string; time: string; lat: number; lon: number; tz: string }, windowMin = 120): TrutineResult | null {
  const candidates = trutineCandidates(b, windowMin);
  return [candidates.recorded, candidates.earlier, candidates.later]
    .filter((r): r is TrutineResult => r !== null)
    .sort((a, b) => a.error - b.error || Math.abs(a.shiftMin) - Math.abs(b.shiftMin))[0] ?? null;
}
