import * as A from "astronomy-engine";

export const SIGNS = [
  { name: "Aries", glyph: "♈", element: "Fire", mode: "Cardinal", archetype: "the Warrior-Initiator" },
  { name: "Taurus", glyph: "♉", element: "Earth", mode: "Fixed", archetype: "the Earth Keeper" },
  { name: "Gemini", glyph: "♊", element: "Air", mode: "Mutable", archetype: "the Divine Messenger" },
  { name: "Cancer", glyph: "♋", element: "Water", mode: "Cardinal", archetype: "the Great Mother" },
  { name: "Leo", glyph: "♌", element: "Fire", mode: "Fixed", archetype: "the Sovereign Child" },
  { name: "Virgo", glyph: "♍", element: "Earth", mode: "Mutable", archetype: "the Sacred Healer" },
  { name: "Libra", glyph: "♎", element: "Air", mode: "Cardinal", archetype: "the Harmonizer" },
  { name: "Scorpio", glyph: "♏", element: "Water", mode: "Fixed", archetype: "the Alchemist" },
  { name: "Sagittarius", glyph: "♐", element: "Fire", mode: "Mutable", archetype: "the Seeker-Philosopher" },
  { name: "Capricorn", glyph: "♑", element: "Earth", mode: "Cardinal", archetype: "the Elder Architect" },
  { name: "Aquarius", glyph: "♒", element: "Air", mode: "Fixed", archetype: "the Visionary Rebel" },
  { name: "Pisces", glyph: "♓", element: "Water", mode: "Mutable", archetype: "the Mystic Dreamer" },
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

export type Position = { key: PlanetKey; lon: number; sign: number; deg: number; house?: number; retro: boolean };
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
};

export type Chart = {
  utc: string;
  positions: Position[];
  asc: number;
  mc: number;
  houses: number[]; // cusp longitudes (equal houses from ASC)
  aspects: Aspect[];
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

/** Convert a wall-clock time in an IANA zone into a UTC Date. */
export function zonedToUtc(date: string, time: string, tz: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const offsetAt = (t: number) => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(new Date(t));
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

/** Approximate Chiron via Keplerian elements (J2000 ecliptic). Accurate to ~1–2°. */
function chironHelio(date: Date) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const a = 13.6483, e = 0.37911, i = rad(6.9349), O = rad(209.2999), w = rad(339.2537);
  const Tp = 2450128.0; // perihelion 1996-02-14
  const n = 360 / (Math.sqrt(a ** 3) * 365.25);
  const M = rad(norm(n * (jd - Tp)));
  let E = M;
  for (let k = 0; k < 30; k++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xv = a * (Math.cos(E) - e), yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const v = Math.atan2(yv, xv), r = Math.hypot(xv, yv);
  const x = r * (Math.cos(O) * Math.cos(v + w) - Math.sin(O) * Math.sin(v + w) * Math.cos(i));
  const y = r * (Math.sin(O) * Math.cos(v + w) + Math.cos(O) * Math.sin(v + w) * Math.cos(i));
  const z = r * Math.sin(v + w) * Math.sin(i);
  return { x, y, z };
}

function eclLon(key: PlanetKey, date: Date): number {
  const p = precession(date);
  if (key === "North Node") {
    const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525;
    return norm(125.04452 - 1934.136261 * T);
  }
  if (key === "Chiron") {
    const c = chironHelio(date);
    const earth = A.Ecliptic(A.HelioVector(A.Body.Earth, date)).vec;
    return norm(deg(Math.atan2(c.y - earth.y, c.x - earth.x)) + p);
  }
  if (key === "Sun") return norm(A.SunPosition(date).elon);
  if (key === "Moon") return norm(A.EclipticGeoMoon(date).lon);
  const vec = A.GeoVector(BODY[key]!, date, true);
  return norm(A.Ecliptic(vec).elon + p);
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
  return { asc, mc };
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

export function computeChart(b: Pick<BirthData, "date" | "time" | "lat" | "lon" | "tz">): Chart {
  const utc = zonedToUtc(b.date, b.time, b.tz);
  const positions = planetPositions(utc);
  const { asc, mc } = angles(utc, b.lat, b.lon);
  const houses = Array.from({ length: 12 }, (_, i) => norm(asc + i * 30));
  for (const p of positions) p.house = Math.floor(norm(p.lon - asc) / 30) + 1;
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
  return { utc: utc.toISOString(), positions, asc, mc, houses, aspects };
}

export function transitAspects(natal: Chart, now = new Date()) {
  const transits = planetPositions(now);
  const out: { transit: Position; natal: PlanetKey | "Ascendant"; type: Aspect["type"]; orb: number }[] = [];
  const natalPts = [...natal.positions.map((p) => ({ k: p.key as PlanetKey | "Ascendant", lon: p.lon })), { k: "Ascendant" as const, lon: natal.asc }];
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
  const lines = c.positions.map((p) => `${p.key}: ${fmtLon(p.lon)}${p.house ? `, house ${p.house}` : ""}${p.retro && p.key !== "North Node" ? " (Rx)" : ""}`);
  lines.push(`Ascendant: ${fmtLon(c.asc)}`, `Midheaven: ${fmtLon(c.mc)}`);
  const asp = c.aspects.slice(0, 18).map((a) => `${a.a} ${a.type} ${a.b} (orb ${a.orb.toFixed(1)}°)`);
  return `Natal chart of ${b.name} — born ${b.date} ${b.time} in ${b.place} (${b.tz}). Equal houses.\n${lines.join("\n")}\nKey aspects:\n${asp.join("\n")}`;
}
