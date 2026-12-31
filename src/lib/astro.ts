import * as A from "astronomy-engine";
import { SIGN_ARCHETYPES } from "./archetypes";
import { CHIRON_DELTAS, CHIRON_START_MS, CHIRON_STEP_DAYS } from "./chiron-ephemeris";

export const SIGNS = [
  { name: "Aries", glyph: "♈", element: "Fire", mode: "Cardinal", archetype: `the ${SIGN_ARCHETYPES.Aries}` },
  { name: "Taurus", glyph: "♉", element: "Earth", mode: "Fixed", archetype: `the ${SIGN_ARCHETYPES.Taurus}` },
  { name: "Gemini", glyph: "♊", element: "Air", mode: "Mutable", archetype: `the ${SIGN_ARCHETYPES.Gemini}` },
  { name: "Cancer", glyph: "♋", element: "Water", mode: "Cardinal", archetype: `the ${SIGN_ARCHETYPES.Cancer}` },
  { name: "Leo", glyph: "♌", element: "Fire", mode: "Fixed", archetype: `the ${SIGN_ARCHETYPES.Leo}` },
  { name: "Virgo", glyph: "♍", element: "Earth", mode: "Mutable", archetype: `the ${SIGN_ARCHETYPES.Virgo}` },
  { name: "Libra", glyph: "♎", element: "Air", mode: "Cardinal", archetype: `the ${SIGN_ARCHETYPES.Libra}` },
  { name: "Scorpio", glyph: "♏", element: "Water", mode: "Fixed", archetype: `the ${SIGN_ARCHETYPES.Scorpio}` },
  { name: "Sagittarius", glyph: "♐", element: "Fire", mode: "Mutable", archetype: `the ${SIGN_ARCHETYPES.Sagittarius}` },
  { name: "Capricorn", glyph: "♑", element: "Earth", mode: "Cardinal", archetype: `the ${SIGN_ARCHETYPES.Capricorn}` },
  { name: "Aquarius", glyph: "♒", element: "Air", mode: "Fixed", archetype: `the ${SIGN_ARCHETYPES.Aquarius}` },
  { name: "Pisces", glyph: "♓", element: "Water", mode: "Mutable", archetype: `the ${SIGN_ARCHETYPES.Pisces}` },
] as const;

export type PlanetKey =
  | "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn"
  | "Uranus" | "Neptune" | "Pluto" | "Chiron" | "North Node";

export const PLANETS: { key: PlanetKey; glyph: string; theme: string }[] = [
  { key: "Sun", glyph: "☉", theme: "conscious identity, the solar Self" },
  { key: "Moon", glyph: "☽", theme: "emotional body, the inner child, memory" },
  { key: "Mercury", glyph: "☿", theme: "mind, language, the psychopomp" },
  { key: "Venus", glyph: "♀", theme: "love, value, the anima of beauty" },
  { key: "Mars", glyph: "♂", theme: "desire, will, the animus of action" },
  { key: "Jupiter", glyph: "♃", theme: "meaning, faith, expansion" },
  { key: "Saturn", glyph: "♄", theme: "structure, time, the threshold guardian" },
  { key: "Uranus", glyph: "♅", theme: "awakening, lightning insight, liberation" },
  { key: "Neptune", glyph: "♆", theme: "transcendent imagination, dissolution, the oceanic" },
  { key: "Pluto", glyph: "♇", theme: "metamorphosis, death and rebirth, the underworld" },
  { key: "Chiron", glyph: "⚷", theme: "the wounded healer, sacred wound, soul integration" },
  { key: "North Node", glyph: "☊", theme: "soul's direction, evolutionary pull" },
];

export const ASPECTS = [
  { name: "Conjunction", angle: 0, orb: 8, glyph: "☌", nature: "fusion" },
  { name: "Sextile", angle: 60, orb: 4, glyph: "⚹", nature: "opportunity" },
  { name: "Square", angle: 90, orb: 7, glyph: "□", nature: "tension" },
  { name: "Trine", angle: 120, orb: 7, glyph: "△", nature: "flow" },
  { name: "Opposition", angle: 180, orb: 8, glyph: "☍", nature: "polarity" },
] as const;

export type Position = { key: PlanetKey; lon: number; sign: number; deg: number; house?: number; retro: boolean; signs?: number[] };
/** `signs` is set only when the birth time is unknown: every sign the planet held that day. */
export type Aspect = { a: PlanetKey | "Ascendant" | "Midheaven"; b: PlanetKey | "Ascendant" | "Midheaven"; type: (typeof ASPECTS)[number]["name"]; orb: number };

export type BirthData = {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  place: string;
  lat: number;
  lon: number;
  tz: string;
  createdAt: number;
  timeUnknown?: boolean; // `time` is then only a noon placeholder
};

export type Chart = {
  utc: string;
  positions: Position[];
  asc: number;
  mc: number;
  houses: number[]; // cusp longitudes, house 1 first
  houseSystem: HouseSystem;
  houseFallback?: boolean; // Placidus impossible at this latitude; equal used
  aspects: Aspect[];
  timeUnknown?: boolean; // no Ascendant, Midheaven or houses: asc and mc are 0 and houses is empty
};

export const norm = (x: number) => ((x % 360) + 360) % 360;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function signOf(lon: number) {
  const l = norm(lon);
  return { sign: Math.floor(l / 30), deg: l % 30 };
}
export function fmtLon(lon: number) {
  const { sign, deg: d } = signOf(lon);
  const whole = Math.floor(d);
  const min = Math.floor((d - whole) * 60);
  return `${whole}°${String(min).padStart(2, "0")}′ ${SIGNS[sign].name}`;
}

/** A position in words, claiming no more than an unknown birth time allows. */
export function placementLabel(p: Pick<Position, "key" | "lon" | "signs">) {
  if (!p.signs) return fmtLon(p.lon);
  const names = p.signs.map((sign) => SIGNS[sign].name).join(" or ");
  if (p.key === "Moon" || p.signs.length > 1) return names;
  return `about ${Math.floor(signOf(p.lon).deg)}° ${names}`;
}

/** Every sign each planet holds across the given moments. */
export function signsAcross(moments: Date[]) {
  const all = moments.map((moment) => planetPositions(moment));
  return new Map(PLANETS.map(({ key }, i) => [key, [...new Set(all.map((positions) => positions[i].sign))]]));
}

const zoneFormats = new Map<string, Intl.DateTimeFormat>();
/** Building a formatter is slow and rectification converts hundreds of times, so keep one per zone. */
function zoneFormat(tz: string) {
  let format = zoneFormats.get(tz);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
    zoneFormats.set(tz, format);
  }
  return format;
}

/** Convert a wall-clock time in an IANA zone into a UTC Date. */
export function zonedToUtc(date: string, time: string, tz: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const offsetAt = (t: number) => {
    const parts = zoneFormat(tz).formatToParts(new Date(t));
    const g = (k: string) => Number(parts.find((p) => p.type === k)?.value);
    return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - t;
  };
  let utc = guess - offsetAt(guess);
  utc = guess - offsetAt(utc);
  return new Date(utc);
}

function precession(date: Date) {
  const years = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.25 * 86400000);
  return (50.29 / 3600) * years;
}

const BODY: Partial<Record<PlanetKey, A.Body>> = {
  Sun: A.Body.Sun, Moon: A.Body.Moon, Mercury: A.Body.Mercury, Venus: A.Body.Venus,
  Mars: A.Body.Mars, Jupiter: A.Body.Jupiter, Saturn: A.Body.Saturn, Uranus: A.Body.Uranus,
  Neptune: A.Body.Neptune, Pluto: A.Body.Pluto,
};

let chironUnwrapped: number[] | null = null;
/** Chiron from the NASA JPL Horizons table (1900–2100), 4-point Lagrange interpolation. */
export function chironLongitude(date: Date): number | null {
  if (!chironUnwrapped) {
    let acc = 0;
    chironUnwrapped = CHIRON_DELTAS.map((d) => (acc += d) / 1000);
  }
  const t = (date.getTime() - CHIRON_START_MS) / (CHIRON_STEP_DAYS * 86400000);
  const i = Math.floor(t);
  if (i < 1 || i + 2 >= chironUnwrapped.length) return null;
  const f = t - i, y = chironUnwrapped;
  const [y0, y1, y2, y3] = [y[i - 1], y[i], y[i + 1], y[i + 2]];
  const v = y0 * (-f * (f - 1) * (f - 2)) / 6 + y1 * ((f + 1) * (f - 1) * (f - 2)) / 2 + y2 * (-(f + 1) * f * (f - 2)) / 2 + y3 * ((f + 1) * f * (f - 1)) / 6;
  return norm(v);
}

/** Fallback outside 1900–2100: Keplerian approximation (~1–2°). */
function chironKepler(date: Date) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const a = 13.6483, e = 0.37911, i = rad(6.9349), O = rad(209.2999), w = rad(339.2537);
  const n = 360 / (Math.sqrt(a ** 3) * 365.25);
  const M = rad(norm(n * (jd - 2450128.0)));
  let E = M;
  for (let k = 0; k < 30; k++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xv = a * (Math.cos(E) - e), yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const v = Math.atan2(yv, xv), r = Math.hypot(xv, yv);
  const x = r * (Math.cos(O) * Math.cos(v + w) - Math.sin(O) * Math.sin(v + w) * Math.cos(i));
  const y = r * (Math.sin(O) * Math.cos(v + w) + Math.cos(O) * Math.sin(v + w) * Math.cos(i));
  const earth = A.RotateVector(A.Rotation_EQJ_ECL(), A.HelioVector(A.Body.Earth, date));
  return norm(deg(Math.atan2(y - earth.y, x - earth.x)) + precession(date));
}

export function eclLon(key: PlanetKey, date: Date): number {
  if (key === "North Node") {
    const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525;
    return norm(125.04452 - 1934.136261 * T);
  }
  if (key === "Chiron") return chironLongitude(date) ?? chironKepler(date);
  if (key === "Sun") return norm(A.SunPosition(date).elon);
  if (key === "Moon") return norm(A.EclipticGeoMoon(date).lon);
  const vec = A.GeoVector(BODY[key]!, date, true);
  // Ecliptic() already gives the ecliptic of date, so precession must not be added again.
  return norm(A.Ecliptic(vec).elon);
}

export function planetPositions(date: Date): Position[] {
  const next = new Date(date.getTime() + 86400000);
  return PLANETS.map(({ key }) => {
    const lon = eclLon(key, date);
    const lon2 = eclLon(key, next);
    let delta = lon2 - lon;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const s = signOf(lon);
    return { key, lon, sign: s.sign, deg: s.deg, retro: key === "North Node" ? true : delta < 0 };
  });
}

export function angles(date: Date, lat: number, lon: number) {
  const gst = A.SiderealTime(date);
  const ramc = rad(norm(gst * 15 + lon));
  const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525;
  const eps = rad(23.439291 - 0.0130042 * T);
  const mc = norm(deg(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps))));
  let asc = norm(deg(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(rad(lat)) * Math.sin(eps)))));
  // ensure ASC is on eastern side (within 180° ahead of MC)
  if (norm(asc - mc) > 180) asc = norm(asc + 180);
  return { asc, mc, ramc: deg(ramc), eps: deg(eps) };
}

export type HouseSystem = "equal" | "placidus";
export const HOUSE_SYSTEMS: { id: HouseSystem; label: string }[] = [
  { id: "placidus", label: "Placidus" },
  { id: "equal", label: "Equal House" },
];

/** Placidus cusps by iterative semi-arc division. Returns null above the polar circles. */
export function placidusCusps(ramc: number, eps: number, lat: number, asc: number, mc: number): number[] | null {
  if (Math.abs(lat) >= 90 - eps) return null;
  const e = rad(eps), phi = rad(lat);
  const cusp = (frac: number, below: boolean) => {
    let R = ramc + (below ? 180 - 90 * frac : 90 * frac);
    let lam = 0;
    for (let k = 0; k < 50; k++) {
      lam = norm(deg(Math.atan2(Math.sin(rad(R)), Math.cos(rad(R)) * Math.cos(e))));
      const dec = Math.asin(Math.sin(e) * Math.sin(rad(lam)));
      const x = Math.tan(phi) * Math.tan(dec);
      if (Math.abs(x) >= 1) return NaN;
      const ad = deg(Math.asin(x));
      const next = below ? ramc + 180 - frac * (90 - ad) : ramc + frac * (90 + ad);
      if (Math.abs(next - R) < 1e-7) break;
      R = next;
    }
    return lam;
  };
  const c11 = cusp(1 / 3, false), c12 = cusp(2 / 3, false), c2 = cusp(2 / 3, true), c3 = cusp(1 / 3, true);
  if ([c11, c12, c2, c3].some(Number.isNaN)) return null;
  const h = [asc, c2, c3, norm(mc + 180), norm(c11 + 180), norm(c12 + 180), norm(asc + 180), norm(c2 + 180), norm(c3 + 180), mc, c11, c12];
  return h;
}

export function houseOf(lon: number, cusps: number[]) {
  for (let i = 0; i < 12; i++) {
    const start = cusps[i], end = cusps[(i + 1) % 12];
    if (norm(lon - start) < norm(end - start)) return i + 1;
  }
  return 1;
}

export function angularDistance(a: number, b: number) {
  const d = Math.abs(norm(a) - norm(b)) % 360;
  return d > 180 ? 360 - d : d;
}

export function findAspect(a: number, b: number) {
  const d = angularDistance(a, b);
  for (const asp of ASPECTS) {
    const orb = Math.abs(d - asp.angle);
    if (orb <= asp.orb) return { type: asp.name, orb };
  }
  return null;
}

/** Positions at local noon, without the angles, houses and Moon aspects that need a birth time. */
function chartWithoutTime(b: Pick<BirthData, "date" | "tz">, system: HouseSystem): Chart {
  const utc = zonedToUtc(b.date, "12:00", b.tz);
  const signs = signsAcross([zonedToUtc(b.date, "00:00", b.tz), utc, zonedToUtc(b.date, "23:59", b.tz)]);
  const positions = planetPositions(utc).map((p) => ({ ...p, signs: signs.get(p.key)! }));
  const pts = positions.filter((p) => p.key !== "North Node" && p.key !== "Moon");
  const aspects = pts.flatMap((p, i) => pts.slice(i + 1).flatMap((q): Aspect[] => {
    const f = findAspect(p.lon, q.lon);
    return f ? [{ a: p.key, b: q.key, type: f.type, orb: f.orb }] : [];
  })).sort((x, y) => x.orb - y.orb);
  return { utc: utc.toISOString(), positions, asc: 0, mc: 0, houses: [], aspects, houseSystem: system, timeUnknown: true };
}

export function computeChart(b: Pick<BirthData, "date" | "time" | "lat" | "lon" | "tz" | "timeUnknown">, system: HouseSystem = "placidus"): Chart {
  if (b.timeUnknown) return chartWithoutTime(b, system);
  const utc = zonedToUtc(b.date, b.time, b.tz);
  const positions = planetPositions(utc);
  const { asc, mc, ramc, eps } = angles(utc, b.lat, b.lon);
  const plac = system === "placidus" ? placidusCusps(ramc, eps, b.lat, asc, mc) : null;
  const houses = plac ?? Array.from({ length: 12 }, (_, i) => norm(asc + i * 30));
  for (const p of positions) p.house = houseOf(p.lon, houses);
  const aspects: Aspect[] = [];
  const pts: { k: Aspect["a"]; lon: number }[] = [
    ...positions.filter((p) => p.key !== "North Node").map((p) => ({ k: p.key, lon: p.lon })),
    { k: "Ascendant", lon: asc },
  ];
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) {
      const f = findAspect(pts[i].lon, pts[j].lon);
      if (f) aspects.push({ a: pts[i].k, b: pts[j].k, type: f.type, orb: f.orb });
    }
  aspects.sort((x, y) => x.orb - y.orb);
  return { utc: utc.toISOString(), positions, asc, mc, houses, aspects, houseSystem: plac ? "placidus" : "equal", houseFallback: system === "placidus" && !plac };
}

export function transitAspects(natal: Chart, now = new Date()) {
  const transits = planetPositions(now);
  const out: { transit: Position; natal: PlanetKey | "Ascendant"; type: Aspect["type"]; orb: number }[] = [];
  const natalPts = [...natal.positions.map((p) => ({ k: p.key as PlanetKey | "Ascendant", lon: p.lon })), { k: "Ascendant" as const, lon: natal.asc }]
    .filter((p) => !natal.timeUnknown || (p.k !== "Ascendant" && p.k !== "Moon"));
  for (const t of transits) {
    if (t.key === "Moon" || t.key === "North Node") continue;
    for (const n of natalPts) {
      const f = findAspect(t.lon, n.lon);
      if (f && f.orb <= 3) out.push({ transit: t, natal: n.k, type: f.type, orb: f.orb });
    }
  }
  return { transits, aspects: out.sort((a, b) => a.orb - b.orb) };
}

export const PHASES = [
  { name: "New Moon", emoji: "🌑", ritual: "Plant a seed-intention in the void. Write one wish you are ready to observe into being.", meditation: "Sit in darkness for nine breaths. Feel the field of pure potential before any form arises." },
  { name: "Waxing Crescent", emoji: "🌒", ritual: "Take one small, visible step toward your intention. Light a candle as witness.", meditation: "Visualize a thread of silver light drawing your intention forward." },
  { name: "First Quarter", emoji: "🌓", ritual: "Name the resistance that has appeared. Thank it, then act anyway.", meditation: "Breathe into the place in your body where friction lives." },
  { name: "Waxing Gibbous", emoji: "🌔", ritual: "Refine. Edit your plan, your words, your altar. Devotion is in the details.", meditation: "Contemplate: what wants to be adjusted so this can ripen?" },
  { name: "Full Moon", emoji: "🌕", ritual: "Illuminate. Write what has been revealed, then release one shadow pattern into water or flame.", meditation: "Bathe in moonlight; let the observer witness every feeling without collapse into judgment." },
  { name: "Waning Gibbous", emoji: "🌖", ritual: "Share a gift or insight. Teach what this cycle taught you.", meditation: "Gratitude scan: name three things that integrated this month." },
  { name: "Last Quarter", emoji: "🌗", ritual: "Forgive and cut cords. Clear one physical space.", meditation: "Exhale long; with each breath let one old story dissolve." },
  { name: "Waning Crescent", emoji: "🌘", ritual: "Rest. Dream. Keep a journal by the bed — the unconscious is speaking.", meditation: "Yoga nidra or simple stillness: surrender to the dark womb before rebirth." },
];

export function lunarPhase(date = new Date()) {
  const angle = A.MoonPhase(date);
  const idx = Math.floor(norm(angle + 22.5) / 45) % 8;
  const illum = A.Illumination(A.Body.Moon, date).phase_fraction;
  const moonLon = norm(A.EclipticGeoMoon(date).lon);
  const nextNew = A.SearchMoonPhase(0, date, 40)?.date;
  const nextFull = A.SearchMoonPhase(180, date, 40)?.date;
  return { angle, illum, phase: PHASES[idx], moonSign: SIGNS[signOf(moonLon).sign], nextNew, nextFull };
}

export function chartSummary(b: BirthData, c: Chart) {
  const lines = c.positions.map((p) => `${p.key}: ${placementLabel(p)}${p.house ? `, house ${p.house}` : ""}${p.retro && p.key !== "North Node" ? " (Rx)" : ""}`);
  if (!c.timeUnknown) lines.push(`Ascendant: ${fmtLon(c.asc)}`, `Midheaven: ${fmtLon(c.mc)}`);
  const asp = c.aspects.slice(0, 18).map((a) => `${a.a} ${a.type} ${a.b} (orb ${a.orb.toFixed(1)}°)`);
  if (c.timeUnknown) return `Natal chart of ${b.name} — born ${b.date} in ${b.place} (${b.tz}), birth time unknown.\nPositions are for noon, so degrees are approximate. The Ascendant, Midheaven, houses and Moon aspects are not known without a birth time.\n${lines.join("\n")}\nKey aspects:\n${asp.join("\n")}`;
  return `Natal chart of ${b.name} — born ${b.date} ${b.time} in ${b.place} (${b.tz}). ${c.houseSystem === "placidus" ? "Placidus" : "Equal"} houses.\n${lines.join("\n")}\nKey aspects:\n${asp.join("\n")}`;
}

// The return Moon is placed against the natal cusps. No return location is assumed.
export function yearAhead(natal: Chart, now: Date) {
  const birth = Date.parse(natal.utc);
  const sun = natal.positions.find(p => p.key === "Sun");
  if (!sun || natal.timeUnknown || natal.houses.length !== 12 || !(now.getTime() >= birth)) return null;
  const day = 86400000;
  const year = 365.2422 * day;
  const first = Math.max(1, Math.floor((now.getTime() - birth) / year));
  for (const n of [first, first + 1, first + 2]) {
    const start = new Date(birth + year * n - 4 * day);
    const date = A.SearchSunLongitude(sun.lon, start, 8)?.date;
    if (!date || date <= now) continue;
    const moon = eclLon("Moon", date);
    const quarters = [90, 180, 270].map(arc =>
      A.SearchSunLongitude(norm(sun.lon + arc), new Date(date.getTime() + (arc - 16) * day), 35)?.date
    );
    return {
      date, quarters,
      moon: SIGNS[signOf(moon).sign]!,
      house: houseOf(moon, natal.houses),
      venus: SIGNS[signOf(eclLon("Venus", date)).sign]!,
    };
  }
  return null;
}
