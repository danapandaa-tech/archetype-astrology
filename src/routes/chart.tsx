import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { PageTitle } from "@/components/SiteHeader";
import { ChartWheel } from "@/components/ChartWheel";
import { TrutineCard } from "@/components/TrutineCard";
import { computeChart, fmtLon, PLANETS, SIGNS, ASPECTS, HOUSE_SYSTEMS, type BirthData } from "@/lib/astro";
import { placementReading, ASPECT_MEANING, ordinal } from "@/lib/interpret";
import { searchPlaces, type Place } from "@/lib/geo";
import { uid, useActiveChart, useActiveChartId, useCharts, useHouseSystem, useRectifiedTimes } from "@/lib/store";
import { rectifiedSnapshot, type RectificationOrigin } from "@/lib/rectified";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

export const Route = createFileRoute("/chart")({
  head: () => ({ meta: [{ title: "Natal Chart — Archetype Astrology" }, { name: "description", content: "Calculate your birth chart: planets, Chiron, houses, Ascendant and major aspects with archetypal interpretations." }, { property: "og:title", content: "Natal Chart — Archetype Astrology" }, { property: "og:description", content: "Calculate your birth chart: planets, Chiron, houses, Ascendant and major aspects with archetypal interpretations." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ChartPage,
});

function BirthForm({ onDone }: { onDone: (rectify: boolean) => void }) {
  const [, setCharts] = useCharts();
  const [, setActive] = useActiveChartId();
  const [rectify, setRectify] = useState(false);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("12:00");
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [place, setPlace] = useState<Place | null>(null);
  useEffect(() => {
    if (place && q === place.name) return undefined;
    const t = setTimeout(() => { searchPlaces(q).then(setResults).catch(() => setResults([])); }, 300);
    return () => clearTimeout(t);
  }, [q, place]);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !time || !place) { toast.error("Please add a birth date, time and place."); return; }
    const b: BirthData = { id: uid(), name: name || "My chart", date, time, place: place.name, lat: place.lat, lon: place.lon, tz: place.tz, createdAt: Date.now() };
    setCharts((cs) => [...cs, b]);
    setActive(b.id);
    toast.success("Your sky has been mapped.");
    onDone(rectify);
  };
  return (
    <form onSubmit={submit} className="glass grid gap-4 rounded-2xl p-6 md:grid-cols-2">
      <div className="space-y-1.5"><Label htmlFor="n">Name</Label><Input id="n" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></div>
      <div className="space-y-1.5"><Label htmlFor="d">Birth date</Label><Input id="d" type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></div>
      <div className="space-y-1.5"><Label htmlFor="t">Birth time (local)</Label><Input id="t" type="time" value={time} onChange={(e) => setTime(e.target.value)} required /></div>
      <div className="relative space-y-1.5">
        <Label htmlFor="p">Birth place</Label>
        <Input id="p" value={q} onChange={(e) => { setQ(e.target.value); setPlace(null); }} placeholder="Search a city…" autoComplete="off" />
        {!place && results.length > 0 && (
          <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-border bg-popover">
            {results.map((r) => (
              <li key={r.name + r.lat}><button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-secondary" onClick={() => { setPlace(r); setQ(r.name); setResults([]); }}>{r.name} <span className="text-xs text-muted-foreground">{r.tz}</span></button></li>
            ))}
          </ul>
        )}
        {place && <p className="text-xs text-muted-foreground">{place.lat.toFixed(2)}°, {place.lon.toFixed(2)}° · {place.tz}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 md:col-span-2">
        <div className="flex min-h-11 items-center gap-3">
          <Checkbox id="rectify" checked={rectify} onCheckedChange={(checked) => setRectify(checked === true)} />
          <Label htmlFor="rectify" className="cursor-pointer">Need birth-time rectification?</Label>
        </div>
        <Button type="submit">{rectify ? "Cast chart & compare times" : "Cast chart"}</Button>
      </div>
    </form>
  );
}

function ChartPage() {
  const { chart: b, ready } = useActiveChart();
  const [charts, setCharts] = useCharts();
  const [activeId, setActive] = useActiveChartId();
  const [adding, setAdding] = useState(false);
  const [system, setSystem] = useHouseSystem();
  const [, setRectified] = useRectifiedTimes();
  const [rectifyRequested, setRectifyRequested] = useState(false);
  const [preview, setPreview] = useState<{ source: string; date: string; time: string; label: string; origin?: RectificationOrigin } | null>(null);
  const source = b ? `${b.id}:${b.date}:${b.time}` : "";
  const candidate = preview?.source === source ? preview : null;
  const shown = b && candidate ? { ...b, date: candidate.date, time: candidate.time } : b;
  const c = useMemo(() => (shown ? computeChart(shown, system) : null), [b, candidate, system]);
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  useEffect(() => {
    if (rectifyRequested && b) scrollTo("rectification");
  }, [rectifyRequested, b?.id]);
  const applyTime = (moment: { date: string; time: string }, label = "Rectified time", origin?: RectificationOrigin) => {
    if (!b) return;
    try {
      const record = rectifiedSnapshot({ ...b, date: moment.date, time: moment.time }, label, origin ?? { date: b.date, time: b.time, windowMin: 120 }, system, uid());
      setRectified((records) => [record, ...records]);
      setCharts((cs) => cs.map((chart) => chart.id === b.id ? { ...chart, date: moment.date, time: moment.time } : chart));
      setPreview(null);
      toast.success(`Birth time saved: ${moment.date} at ${moment.time}.`);
      scrollTo("chart-preview");
    } catch {
      toast.error("Your browser could not save this time. Please free some storage and try again.");
    }
  };
  if (!ready) return null;
  return (
    <div>
      <PageTitle eyebrow="The astronomical engine" title={b ? b.name : "Cast your natal chart"}>
        {b ? `Born ${b.date} at ${b.time} · ${b.place}` : "Enter your birth moment. Time and place determine your Ascendant and houses."}
      </PageTitle>
      {charts.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {charts.map((x) => (
            <span key={x.id} className={`flex items-center gap-1 rounded-full border px-3 py-1 text-sm ${(activeId ?? charts[0].id) === x.id ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>
              <button onClick={() => setActive(x.id)}>{x.name}</button>
              <button aria-label={`Delete ${x.name}`} onClick={() => setCharts((cs) => cs.filter((y) => y.id !== x.id))}><Trash2 className="h-3.5 w-3.5" /></button>
            </span>
          ))}
          {b && <Button variant="outline" size="sm" onClick={() => { setRectifyRequested(true); scrollTo("rectification"); }}>Birth-time rectification</Button>}
          <Button asChild variant="outline" size="sm"><Link to="/rectified">Saved rectified times</Link></Button>
          <Button variant="outline" size="sm" onClick={() => setAdding((a) => !a)}>{adding ? "Cancel" : "+ New chart"}</Button>
        </div>
      )}
      {(!b || adding) && <div className="mb-10"><BirthForm onDone={(rectify) => { setAdding(false); setPreview(null); setRectifyRequested(rectify); }} /></div>}
      {c && b && (
        <div className="space-y-10">
          <div id="chart-preview" className="scroll-mt-24 space-y-4">
            {candidate && <div className="flex flex-wrap items-center justify-between gap-3 border-y border-primary/40 py-3" role="status">
              <p className="text-sm text-primary">Preview · {candidate.label} · {candidate.date} at {candidate.time} <span className="text-muted-foreground">— saved time: {b.time}</span></p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => { if (candidate) applyTime(candidate, candidate.label, candidate.origin); }}>Apply as birth time</Button>
                <Button size="sm" variant="outline" onClick={() => setPreview(null)}>Back to recorded</Button>
                <Button size="sm" variant="ghost" onClick={() => scrollTo("rectification")}>Compare candidates</Button>
              </div>
            </div>}
          <div className="grid gap-8 lg:grid-cols-[480px_1fr]">
            <div className="glass flex items-center justify-center rounded-2xl p-4"><ChartWheel chart={c} /></div>
            <div className="glass overflow-x-auto rounded-2xl p-5">
              <div className="mb-4 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="House system">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">House system</span>
                {HOUSE_SYSTEMS.map((h) => (
                  <button key={h.id} role="radio" aria-checked={system === h.id} onClick={() => setSystem(h.id)}
                    className={`rounded-full border px-3 py-1 text-sm transition-colors ${system === h.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>{h.label}</button>
                ))}
              </div>
              {c.houseFallback && <p className="mb-3 text-xs text-destructive">Placidus can't be calculated this close to the poles, so Equal House is shown.</p>}
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs uppercase tracking-widest text-primary"><th className="pb-2">Point</th><th>Position</th><th>House</th></tr></thead>
                <tbody>
                  {c.positions.map((p) => (
                    <tr key={p.key} className="border-t border-border">
                      <td className="py-2">{PLANETS.find((x) => x.key === p.key)?.glyph} {p.key}</td>
                      <td>{fmtLon(p.lon)} {p.retro && p.key !== "North Node" && <span className="text-destructive">℞</span>}</td>
                      <td>{p.house}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-border"><td className="py-2">ASC Ascendant</td><td>{fmtLon(c.asc)}</td><td>1</td></tr>
                  <tr className="border-t border-border"><td className="py-2">MC Midheaven</td><td>{fmtLon(c.mc)}</td><td>—</td></tr>
                </tbody>
              </table>
              <div className="mt-4 grid grid-cols-3 gap-1 text-xs text-muted-foreground sm:grid-cols-4">{c.houses.map((h, i) => <span key={i}>{ordinal(i + 1)}: {fmtLon(h)}</span>)}</div>
              <p className="mt-3 text-xs text-muted-foreground">Tropical zodiac · {c.houseSystem === "placidus" ? "Placidus" : "Equal House"} cusps · Chiron from NASA JPL Horizons data.</p>
            </div>
          </div>
          </div>
          <div id="rectification" className="scroll-mt-24">
            <TrutineCard key={b.id} b={b} initialOpen={rectifyRequested}
              onPreview={(r, label, origin) => { setPreview({ source, date: r.date, time: r.time, label, ...(origin ? { origin } : {}) }); scrollTo("chart-preview"); }}
              onApply={(r, label, origin) => applyTime(r, label, origin)}
              onReset={() => setPreview(null)} />
          </div>
          <section>
            <h2 className="mb-4 font-display text-3xl">Archetypal placements</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {[{ key: "Ascendant", lon: c.asc, house: 1 }, ...c.positions].map((p) => {
                const sign = Math.floor(p.lon / 30);
                const special = ["Chiron", "Uranus", "Neptune", "Pluto"].includes(p.key);
                return (
                  <div key={p.key} className={`glass rounded-2xl p-5 ${special ? "ring-1 ring-amethyst/50" : ""}`}>
                    <p className="text-xs uppercase tracking-widest text-primary">{p.key} in {SIGNS[sign].name}{p.house ? ` · ${ordinal(p.house)} house` : ""}</p>
                    <p className="mt-2 text-sm leading-relaxed">
                      {p.key === "Ascendant" ? `You meet the world as ${SIGNS[sign].archetype}; this is the doorway through which your soul incarnates — the house of self, body and the mask of emergence.` : placementReading(p.key as never, sign, p.house)}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
          <section>
            <h2 className="mb-4 font-display text-3xl">Major aspects</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {c.aspects.map((a, i) => (
                <div key={i} className="glass rounded-xl p-4 text-sm">
                  <p className="font-display text-lg">{a.a} {ASPECTS.find((x) => x.name === a.type)?.glyph} {a.b} <span className="text-xs text-muted-foreground">{a.type} · orb {a.orb.toFixed(1)}°</span></p>
                  <p className="mt-1 text-muted-foreground">{a.a} and {a.b} {ASPECT_MEANING[a.type]}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
