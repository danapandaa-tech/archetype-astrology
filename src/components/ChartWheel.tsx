import { PLANETS, SIGNS, norm, type Chart } from "@/lib/astro";

const ASPECT_STROKE: Record<string, string> = {
  Trine: "var(--nebula)", Sextile: "var(--nebula)", Square: "var(--destructive)", Opposition: "var(--amethyst)", Conjunction: "var(--gold)",
};

export function ChartWheel({ chart }: { chart: Chart }) {
  const size = 480, c = size / 2;
  // ASC sits at the left (180° in screen space), zodiac runs counter-clockwise
  const pt = (lon: number, r: number) => {
    const a = ((180 + (lon - chart.asc)) * Math.PI) / 180;
    return { x: c + r * Math.cos(a), y: c - r * Math.sin(a) };
  };
  const placed = [...chart.positions].sort((a, b) => a.lon - b.lon);
  const display: { key: string; lon: number; glyph: string; r: number }[] = [];
  placed.forEach((p) => {
    const prev = display[display.length - 1];
    const crowd = prev && norm(p.lon - prev.lon) < 7;
    display.push({ key: p.key, lon: p.lon, glyph: PLANETS.find((x) => x.key === p.key)!.glyph, r: crowd && prev.r === 160 ? 138 : 160 });
  });
  const lonOf = (k: string) => (k === "Ascendant" ? chart.asc : chart.positions.find((p) => p.key === k)?.lon ?? 0);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full max-w-[480px]" role="img" aria-label="Natal chart wheel">
      <defs>
        <radialGradient id="wheelGlow"><stop offset="0%" stopColor="var(--amethyst)" stopOpacity="0.25" /><stop offset="100%" stopColor="var(--background)" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx={c} cy={c} r={230} fill="url(#wheelGlow)" />
      <circle cx={c} cy={c} r={225} fill="none" stroke="var(--gold)" strokeOpacity="0.6" />
      <circle cx={c} cy={c} r={190} fill="none" stroke="var(--gold)" strokeOpacity="0.4" />
      <circle cx={c} cy={c} r={115} fill="none" stroke="var(--gold)" strokeOpacity="0.25" />
      {SIGNS.map((s, i) => {
        const a = pt(i * 30, 190), b = pt(i * 30, 225), g = pt(i * 30 + 15, 207);
        return (
          <g key={s.name}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--gold)" strokeOpacity="0.5" />
            <text x={g.x} y={g.y} textAnchor="middle" dominantBaseline="central" fontSize="17" fill="var(--gold)">{s.glyph + "\uFE0E"}</text>
          </g>
        );
      })}
      {chart.houses.map((h, i) => {
        const a = pt(h, 115), b = pt(h, 190), n = pt(h + 15, 102);
        return (
          <g key={i}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--foreground)" strokeOpacity={i % 3 === 0 ? 0.7 : 0.15} strokeWidth={i % 3 === 0 ? 1.5 : 1} />
            <text x={n.x} y={n.y} textAnchor="middle" dominantBaseline="central" fontSize="10" fill="var(--muted-foreground)">{i + 1}</text>
          </g>
        );
      })}
      {chart.aspects.filter((a) => a.type !== "Conjunction").slice(0, 24).map((a, i) => {
        const p = pt(lonOf(a.a), 112), q = pt(lonOf(a.b), 112);
        return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={ASPECT_STROKE[a.type]} strokeOpacity={0.55} strokeWidth={1} />;
      })}
      {display.map((d) => {
        const p = pt(d.lon, d.r), tick = pt(d.lon, 188), tick2 = pt(d.lon, 180);
        return (
          <g key={d.key}>
            <line x1={tick.x} y1={tick.y} x2={tick2.x} y2={tick2.y} stroke="var(--foreground)" />
            <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize="19" fill={d.key === "Chiron" ? "var(--amethyst)" : ["Uranus", "Neptune", "Pluto"].includes(d.key) ? "var(--nebula)" : "var(--foreground)"}>{d.glyph + "\uFE0E"}</text>
          </g>
        );
      })}
      {(() => { const p = pt(chart.asc, 236); return <text x={p.x - 6} y={p.y} textAnchor="end" dominantBaseline="central" fontSize="11" fill="var(--gold)">ASC</text>; })()}
      {(() => { const p = pt(chart.mc, 236); return <text x={p.x} y={p.y - 4} textAnchor="middle" fontSize="11" fill="var(--gold)">MC</text>; })()}
    </svg>
  );
}
