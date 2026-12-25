import * as A from "astronomy-engine";
import { angles, angularDistance, norm, zonedToUtc } from "./astro";

export type TrutineResult = { date: string; time: string; shiftMin: number; conception: Date; error: number; asc: number; mc: number; conceptionMoon: number; pole: "Ascendant" | "Descendant" };
export type TrutineCandidates = { earlier: TrutineResult | null; later: TrutineResult | null; recorded: TrutineResult | null };

const moonLon = (d: Date) => norm(A.EclipticGeoMoon(d).lon);
const signed = (a: number, b: number) => ((a - b + 540) % 360) - 180;

const DAY = 86400000;
type Sample = { t: number; lon: number };

/** The Moon's path around birth − 273 days, sampled once so each candidate minute can reuse it. */
function moonTrack(birth: Date, windowMin: number): Sample[] {
  const pad = windowMin * 60000 + DAY;
  const track: Sample[] = [];
  for (let t = birth.getTime() - 287 * DAY - pad; t <= birth.getTime() - 259 * DAY + pad; t += DAY / 4) track.push({ t, lon: moonLon(new Date(t)) });
  return track;
}

/** Instant nearest birth − 273 days when the Moon reaches `target` longitude. */
function conceptionMoment(birth: Date, target: number, track: Sample[]): Date | null {
  const ideal = birth.getTime() - 273 * DAY;
  let bracket: [number, number] | null = null;
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1], b = track[i];
    if (signed(a.lon, target) < 0 && signed(b.lon, target) >= 0 && signed(b.lon, target) < 90 && (!bracket || Math.abs(b.t - ideal) < Math.abs(bracket[1] - ideal))) bracket = [a.t, b.t];
  }
  if (!bracket) return null;
  let [lo, hi] = bracket;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (signed(moonLon(new Date(m)), target) < 0) lo = m; else hi = m; }
  return new Date((lo + hi) / 2);
}

export function shiftLocal(date: string, time: string, min: number) {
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
  const track = moonTrack(zonedToUtc(b.date, b.time, b.tz), windowMin);
  for (let s = -windowMin; s <= windowMin; s++) {
    const l = shiftLocal(b.date, b.time, s);
    const birth = zonedToUtc(l.date, l.time, b.tz);
    const { asc, mc } = angles(birth, b.lat, b.lon);
    const moon = moonLon(birth);
    const above = norm(moon - asc) > 180;
    const c = conceptionMoment(birth, above ? asc : norm(asc + 180), track);
    if (!c) continue;
    const cAsc = angles(c, b.lat, b.lon).asc;
    const error = Math.min(angularDistance(moon, cAsc), angularDistance(moon, norm(cAsc + 180)));
    const side = s < 0 ? "earlier" : s > 0 ? "later" : "recorded";
    const best = results[side];
    if (!best || error < best.error || (error === best.error && Math.abs(s) < Math.abs(best.shiftMin))) {
      results[side] = { ...l, shiftMin: s, conception: c, error, asc, mc, conceptionMoon: moonLon(c), pole: above ? "Ascendant" : "Descendant" };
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

export type SyzygyResult = { date: string; time: string; shiftMin: number; error: number; asc: number; mc: number; pole: "Ascendant" | "Descendant"; syzygy: { kind: "New Moon" | "Full Moon"; date: Date; lon: number; luminary: "Sun" | "Moon" } };
export type SyzygyCandidates = { earlier: SyzygyResult | null; later: SyzygyResult | null; recorded: SyzygyResult | null };

/** Most recent New or Full Moon before `d`. */
export function prenatalSyzygy(d: Date) {
  const start = new Date(d.getTime() - 32 * 86400000);
  let best: { kind: "New Moon" | "Full Moon"; date: Date } | null = null;
  for (const [kind, phase] of [["New Moon", 0], ["Full Moon", 180]] as const) {
    let t = A.SearchMoonPhase(phase, start, 40);
    while (t && t.date < d) {
      if (!best || t.date > best.date) best = { kind, date: t.date };
      t = A.SearchMoonPhase(phase, new Date(t.date.getTime() + 86400000), 40);
    }
  }
  return best;
}

/**
 * Prenatal syzygy (Ptolemaic animodar, simplified): the degree of the preceding New Moon,
 * or at a Full Moon the luminary above the birth horizon, should fall on the natal
 * Ascendant or Descendant. Each side of the recorded time is searched independently.
 */
export function syzygyCandidates(b: { date: string; time: string; lat: number; lon: number; tz: string }, windowMin = 120): SyzygyCandidates {
  const results: SyzygyCandidates = { earlier: null, later: null, recorded: null };
  if (!Number.isInteger(windowMin) || windowMin < 0) return results;
  const base = prenatalSyzygy(zonedToUtc(b.date, b.time, b.tz));
  if (!base) return results;
  const sunAt = norm(A.SunPosition(base.date).elon);
  const moonAt = moonLon(base.date);
  for (let s = -windowMin; s <= windowMin; s++) {
    const l = shiftLocal(b.date, b.time, s);
    const birth = zonedToUtc(l.date, l.time, b.tz);
    if (birth <= base.date) continue;
    const { asc, mc } = angles(birth, b.lat, b.lon);
    let luminary: "Sun" | "Moon" = "Moon";
    if (base.kind === "Full Moon" && norm(norm(A.SunPosition(birth).elon) - asc) > 180) luminary = "Sun";
    const lon = luminary === "Sun" ? sunAt : moonAt;
    const dA = angularDistance(lon, asc), dD = angularDistance(lon, norm(asc + 180));
    const error = Math.min(dA, dD);
    const side = s < 0 ? "earlier" : s > 0 ? "later" : "recorded";
    const best = results[side];
    if (!best || error < best.error || (error === best.error && Math.abs(s) < Math.abs(best.shiftMin))) {
      results[side] = { ...l, shiftMin: s, error, asc, mc, pole: dA <= dD ? "Ascendant" : "Descendant", syzygy: { kind: base.kind, date: base.date, lon, luminary } };
    }
  }
  return results;
}

/** Fit bands on the unrounded error, in degrees. They describe the angle only, never the certainty of a birth time. */
export const FIT_BANDS = [
  { label: "Exact", below: 0.25 },
  { label: "Close", below: 1 },
  { label: "Moderate", below: 2.5 },
] as const;
export type Fit = (typeof FIT_BANDS)[number]["label"] | "Weak";

export function fitLabel(error: number): Fit {
  return FIT_BANDS.find((band) => error < band.below)?.label ?? "Weak";
}

/** Angular error in both units, e.g. "0.13° · 7.8′". Large errors drop the arcminute decimal. */
export const fmtError = (error: number) => `${error.toFixed(2)}° · ${(error * 60).toFixed(error < 2.5 ? 1 : 0)}′`;
