import { useState } from "react";
import { X } from "lucide-react";
import { PLANETS, SIGNS, norm, placementLabel, type Chart } from "@/lib/astro";
import { placementReading, ASPECT_MEANING } from "@/lib/interpret";

const ASPECT_STROKE: Record<string, string> = {
  Trine: "var(--nebula)", Sextile: "var(--nebula)", Square: "var(--destructive)", Opposition: "var(--amethyst)", Conjunction: "var(--gold)",
};

export function ChartWheel({ chart }: { chart: Chart }) {
  const size = 480, c = size / 2;
  // Without a birth time asc is 0, so 0° Aries sits at the left instead.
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
  const [sel, setSel] = useState<{ kind: "planet"; key: string } | { kind: "aspect"; i: number } | null>(null);
  const key = (fn: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } };
  const shownAspects = chart.aspects.filter((a) => a.type !== "Conjunction").slice(0, 24);
  let panel: { title: string; body: string } | null = null;
  if (sel?.kind === "planet") {
    const p = chart.positions.find((x) => x.key === sel.key);
    if (p) panel = { title: `${PLANETS.find((x) => x.key === p.key)?.glyph ?? ""} ${p.key} · ${placementLabel(p)}${p.house ? ` · house ${p.house}` : ""}`, body: (p.signs ?? [p.sign]).map((sign) => placementReading(p.key, sign, p.house)).join(" Or: ") };
  } else if (sel?.kind === "aspect") {
    const a = shownAspects[sel.i];
    if (a) panel = { title: `${a.a} ${a.type} ${a.b} · orb ${a.orb.toFixed(1)}°`, body: `${a.a} and ${a.b} ${ASPECT_MEANING[a.type]}` };
  }
  return (
    <div className="w-full max-w-[480px]">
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
      {shownAspects.map((a, i) => {
        const p = pt(lonOf(a.a), 112), q = pt(lonOf(a.b), 112);
        const on = sel?.kind === "aspect" && sel.i === i;
        return (
          <g key={i} role="button" tabIndex={0} aria-label={`${a.a} ${a.type} ${a.b}`} className="cursor-pointer" onClick={() => setSel({ kind: "aspect", i })} onKeyDown={key(() => setSel({ kind: "aspect", i }))}>
            <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="transparent" strokeWidth={12} />
            <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={ASPECT_STROKE[a.type]} strokeOpacity={on ? 1 : 0.55} strokeWidth={on ? 2.5 : 1} />
          </g>
        );
      })}
      {display.map((d) => {
        const p = pt(d.lon, d.r), tick = pt(d.lon, 188), tick2 = pt(d.lon, 180);
        return (
          <g key={d.key} role="button" tabIndex={0} aria-label={`${d.key} — explain`} className="cursor-pointer" onClick={() => setSel({ kind: "planet", key: d.key })} onKeyDown={key(() => setSel({ kind: "planet", key: d.key }))}>
            <circle cx={p.x} cy={p.y} r={26} fill="transparent" className="md:hidden" />
            <circle cx={p.x} cy={p.y} r={14} fill={sel?.kind === "planet" && sel.key === d.key ? "var(--amethyst)" : "transparent"} fillOpacity={0.3} />
            <line x1={tick.x} y1={tick.y} x2={tick2.x} y2={tick2.y} stroke="var(--foreground)" />
            <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize="19" fill={d.key === "Chiron" ? "var(--amethyst)" : ["Uranus", "Neptune", "Pluto"].includes(d.key) ? "var(--nebula)" : "var(--foreground)"}>{d.glyph + "\uFE0E"}</text>
          </g>
        );
      })}
      {/* The Ascendant always sits at the far left, so its label is turned to fit inside the edge. */}
      {!chart.timeUnknown && <text transform={`translate(8 ${c}) rotate(-90)`} textAnchor="middle" dominantBaseline="central" fontSize="11" fill="var(--gold)">ASC</text>}
      {!chart.timeUnknown && (() => { const p = pt(chart.mc, 236); return <text x={p.x} y={p.y - 4} textAnchor="middle" fontSize="11" fill="var(--gold)">MC</text>; })()}
    </svg>
    <p className="mt-2 text-center text-xs text-muted-foreground">Tap a planet or aspect line to explore its meaning.</p>
    {panel && (
      <div role="region" aria-live="polite" className="mt-3 rounded-xl border border-border bg-background/60 p-4 text-left">
        <div className="flex items-start justify-between gap-3">
          <p className="font-display text-lg text-primary">{panel.title}</p>
          <button onClick={() => setSel(null)} aria-label="Close explanation" className="-m-3 p-3 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
        </div>
        <p className="mt-1 text-sm leading-relaxed">{panel.body}</p>
        <p className="mt-2 text-xs italic text-muted-foreground">A pattern to explore. A possibility to inhabit.</p>
      </div>
    )}
    </div>
  );
}
