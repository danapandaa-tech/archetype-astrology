import { ASPECTS, eclLon, fmtLon, norm, PLANETS, planetPositions, SIGNS, type PlanetKey } from "./astro";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** The Moon's aspects to these end when it goes void of course: the Sun and planets, as modern almanacs count them. */
const ASPECTED: PlanetKey[] = ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
/** Every separation, going round the circle, that makes a major aspect. */
const ANGLES = ASPECTS.flatMap(({ angle }) => (angle === 0 || angle === 180 ? [angle] : [angle, 360 - angle]));

const signed = (x: number) => norm(x + 180) - 180;
const signName = (lon: number) => SIGNS[Math.floor(norm(lon) / 30)]!.name;

/** A longitude track sampled at a fixed step, unwrapped so it never jumps at 0° Aries. */
function track(key: PlanetKey, from: number, to: number, step: number) {
  const values: number[] = [];
  for (let t = from; t <= to + step; t += step) {
    const lon = eclLon(key, new Date(t));
    values.push(values.length ? values.at(-1)! + signed(lon - values.at(-1)!) : lon);
  }
  return (t: number) => {
    const x = (t - from) / step;
    const i = Math.min(values.length - 2, Math.floor(x));
    return values[i]! + (values[i + 1]! - values[i]!) * (x - i);
  };
}

export type MoonSign = { sign: string; start: number; end: number; voidFrom: number };

/** The Moon's signs from the one it is in now, with the time of its last major aspect in each. */
export function moonSigns(now: Date, days = 30): MoonSign[] {
  const from = now.getTime() - 3 * DAY;
  const to = now.getTime() + (days + 3) * DAY;
  const moon = track("Moon", from, to, HOUR);
  const others = ASPECTED.map((key) => track(key, from, to, DAY));
  const steps = Math.floor((to - from) / HOUR);
  const changes: number[] = [];
  const aspects: number[] = [];
  /** When a steadily rising value passes a multiple of 360 plus the target, within one hour. */
  const crossing = (a: number, b: number, target: number, t: number) => {
    const before = signed(a - target);
    const after = before + (b - a);
    return before < 0 && after >= 0 && b - a < 5 ? t + (HOUR * -before) / (after - before) : null;
  };
  for (let i = 0; i < steps; i++) {
    const t = from + i * HOUR;
    const [a, b] = [moon(t), moon(t + HOUR)];
    if (Math.floor(a / 30) !== Math.floor(b / 30)) changes.push(t + (HOUR * (Math.floor(b / 30) * 30 - a)) / (b - a));
    for (const other of others) {
      const [x, y] = [a - other(t), b - other(t + HOUR)];
      for (const angle of ANGLES) {
        const at = crossing(x, y, angle, t);
        if (at !== null) aspects.push(at);
      }
    }
  }
  return changes.slice(0, -1).flatMap((start, i) => {
    const end = changes[i + 1]!;
    if (end <= now.getTime() || start > now.getTime() + days * DAY) return [];
    const last = Math.max(start, ...aspects.filter((t) => t >= start && t < end));
    return [{ sign: signName(moon((start + end) / 2)), start, end, voidFrom: last }];
  });
}

/** Sign changes and turns of direction for the planets, to the day. */
function planetChanges(now: Date, days: number) {
  const at = Array.from({ length: days + 1 }, (_, i) => planetPositions(new Date(now.getTime() + i * DAY)));
  return PLANETS.flatMap(({ key }, k) => {
    if (key === "Moon" || key === "North Node") return [];
    return at.slice(1).flatMap((positions, i) => {
      const [was, is] = [at[i]![k]!, positions[k]!];
      const date = day(now.getTime() + (i + 1) * DAY);
      return [
        ...(was.sign !== is.sign ? [`${key} enters ${SIGNS[is.sign]!.name} by ${date}`] : []),
        ...(was.retro !== is.retro ? [`${key} turns ${is.retro ? "retrograde" : "direct"} around ${date}`] : []),
      ];
    });
  });
}

const day = (t: number) => new Date(t).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
const minute = (t: number) => {
  const rounded = Math.round(t / 60_000) * 60_000;
  return `${day(rounded)} ${new Date(rounded).toISOString().slice(11, 16)}`;
};

/** The calculated sky for the next month, so timing answers never rest on the model's memory. */
export function skyCalendar(now = new Date(), days = 30) {
  const moon = moonSigns(now, days);
  const current = moon[0]!;
  const isVoid = now.getTime() >= current.voidFrom;
  const changes = planetChanges(now, days);
  return [
    `SKY CALENDAR, calculated by the site. All times are UTC. It is now ${minute(now.getTime())}.`,
    `Sky now: ${planetPositions(now).map((p) => `${p.key} ${fmtLon(p.lon)}${p.retro && p.key !== "North Node" ? " Rx" : ""}`).join("; ")}`,
    `The Moon is in ${current.sign} until ${minute(current.end)}, and ${isVoid ? "is void of course now" : `goes void of course ${minute(current.voidFrom)}`}.`,
    "Moon signs, each with its void of course period (from its last major aspect to the Sun or a planet until it changes sign):",
    ...moon.map((m) => `* ${m.sign}: ${minute(m.start)} to ${minute(m.end)}, void from ${minute(m.voidFrom)}`),
    `Planets in the next ${days} days: ${changes.join("; ") || "no sign changes or turns"}`,
  ].join("\n");
}
