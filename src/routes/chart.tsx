import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { PageTitle } from "@/components/SiteHeader";
import { ChartWheel } from "@/components/ChartWheel";
import { EngineNote } from "@/components/EngineNote";
import { TrutineCard } from "@/components/TrutineCard";
import { computeChart, fmtLon, placementLabel, PLANETS, SIGNS, ASPECTS, HOUSE_SYSTEMS, type BirthData } from "@/lib/astro";
import { placementReading, ASPECT_MEANING, ordinal } from "@/lib/interpret";
import { searchPlaces, type Place } from "@/lib/geo";
import { uid, useActiveChart, useActiveChartId, useCharts, useHouseSystem } from "@/lib/store";
import type { RectificationOrigin } from "@/lib/rectified";
import { useApplyTime, type Moment } from "@/lib/use-apply-time";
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
  const [time, setTime] = useState("");
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [place, setPlace] = useState<Place | null>(null);
  const [search, setSearch] = useState<"idle" | "searching" | "empty" | "failed">("idle");
  useEffect(() => {
    if (place && q === place.name) return undefined;
    setResults([]);
    if (q.trim().length < 2) { setSearch("idle"); return undefined; }
    setSearch("searching");
    let current = true;
    const t = setTimeout(() => {
      searchPlaces(q)
        .then((found) => { if (current) { setResults(found); setSearch(found.length ? "idle" : "empty"); } })
        .catch(() => { if (current) setSearch("failed"); });
    }, 300);
    return () => { current = false; clearTimeout(t); };
  }, [q, place]);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) { toast.error("Please add a birth date."); return; }
    if (!time && !timeUnknown) { toast.error("Please add a birth time, or tick that you don't know it."); return; }
    if (!place) { toast.error("Please search for your birth place and pick it from the list."); document.getElementById("p")?.focus(); return; }
    const b: BirthData = { id: uid(), name: name || "My chart", date, time: timeUnknown ? "12:00" : time, ...(timeUnknown ? { timeUnknown } : {}), place: place.name, lat: place.lat, lon: place.lon, tz: place.tz, createdAt: Date.now() };
    setCharts((cs) => [...cs, b]);
    setActive(b.id);
    toast.success("Your sky has been mapped.");
    onDone(rectify);
  };
  return (
    <form onSubmit={submit} className="glass grid gap-4 rounded-2xl p-6 md:grid-cols-2">
      <div className="space-y-1.5"><Label htmlFor="n">Name</Label><Input id="n" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></div>
      <div className="space-y-1.5"><Label htmlFor="d">Birth date</Label><Input id="d" type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></div>
      <div className="space-y-1.5"><Label htmlFor="t">Birth time (local)</Label><Input id="t" type="time" value={timeUnknown ? "" : time} onChange={(e) => setTime(e.target.value)} required={!timeUnknown} disabled={timeUnknown} />
        <div className="flex min-h-11 items-center gap-3 md:min-h-8">
          <Checkbox id="no-time" checked={timeUnknown} onCheckedChange={(checked) => setTimeUnknown(checked === true)} />
          <Label htmlFor="no-time" className="cursor-pointer text-muted-foreground">I don't know my birth time</Label>
        </div>
      </div>
      <div className="relative space-y-1.5">
        <Label htmlFor="p">Birth place</Label>
        <Input id="p" value={q} onChange={(e) => { setQ(e.target.value); setPlace(null); }} placeholder="Search a city…" autoComplete="off" />
        {!place && results.length > 0 && (
          <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-border bg-popover">
            {results.map((r) => (
              <li key={r.name + r.lat}><button type="button" className="min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-secondary" onClick={() => { setPlace(r); setQ(r.name); setResults([]); }}>{r.name} <span className="text-xs text-muted-foreground">{r.tz}</span></button></li>
            ))}
          </ul>
        )}
        <p role="status" className="text-xs text-muted-foreground empty:hidden">
          {!place && search === "searching" && "Searching…"}
          {!place && search === "empty" && "No place found. Try the nearest larger town, or another spelling."}
          {!place && search === "failed" && "Place search is unavailable right now. Check your connection, then edit the name to try again."}
        </p>
        {place && <p className="text-xs text-muted-foreground">{place.lat.toFixed(2)}°, {place.lon.toFixed(2)}° · {place.tz}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 md:col-span-2">
        <div className="flex min-h-11 items-center gap-3">
          <Checkbox id="rectify" checked={rectify} onCheckedChange={(checked) => setRectify(checked === true)} />
          <Label htmlFor="rectify" className="cursor-pointer">Need birth-time rectification?</Label>
        </div>
        <Button type="submit" className="h-11 w-full sm:w-auto md:h-9">{rectify ? "Cast chart & compare times" : "Cast chart"}</Button>
      </div>
      <p className="text-xs text-muted-foreground md:col-span-2">The chart is calculated and saved in this browser. Only the place name you type is sent out, to Open-Meteo, to find its coordinates.</p>
    </form>
  );
}

function ChartPage() {
  const { chart: b, ready } = useActiveChart();
  const [charts, setCharts] = useCharts();
  const [activeId, setActive] = useActiveChartId();
  const [adding, setAdding] = useState(false);
  const [system, setSystem] = useHouseSystem();
  const saveTime = useApplyTime();
  const [rectifyRequested, setRectifyRequested] = useState(false);
  const [preview, setPreview] = useState<{ source: string; date: string; time: string; label: string; origin?: RectificationOrigin } | null>(null);
  const source = b ? `${b.id}:${b.date}:${b.time}` : "";
  const candidate = preview?.source === source ? preview : null;
  const shown = b && candidate ? { ...b, date: candidate.date, time: candidate.time, timeUnknown: false } : b;
  const c = useMemo(() => (shown ? computeChart(shown, system) : null), [b, candidate, system]);
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  useEffect(() => {
    if (rectifyRequested && b) scrollTo("rectification");
  }, [rectifyRequested, b?.id]);
  const applyTime = (moment: Moment, label?: string, origin?: RectificationOrigin) => {
    if (!b || !saveTime(b, moment, label, origin)) return;
    setPreview(null);
    scrollTo("chart-preview");
  };
  const removeChart = (chart: BirthData) => {
    const before = charts;
    setCharts((cs) => cs.filter((y) => y.id !== chart.id));
    toast(`${chart.name} deleted.`, { action: { label: "Undo", onClick: () => setCharts((cs) => {
      if (cs.some((y) => y.id === chart.id)) return cs;
      const at = before.findIndex((y) => y.id === chart.id);
      return [...cs.slice(0, at), chart, ...cs.slice(at)];
    }) } });
  };
  if (!ready) return null;
  return (
    <div>
      <PageTitle eyebrow="Computed in your browser" title={b ? b.name : "Cast your natal chart"}>
        {b ? `Born ${b.date} ${b.timeUnknown ? "· birth time unknown" : `at ${b.time}`} · ${b.place}` : "Enter your birth moment. Time and place determine your Ascendant and houses."}
      </PageTitle>
      {charts.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {charts.map((x) => (
            <span key={x.id} className={`flex max-w-full items-center rounded-full border pl-1 text-sm ${(activeId ?? charts[0].id) === x.id ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>
              <button className="min-h-11 min-w-0 truncate px-3 md:min-h-8" aria-pressed={(activeId ?? charts[0].id) === x.id} onClick={() => setActive(x.id)}>{x.name}</button>
              <button className="flex h-11 w-11 shrink-0 items-center justify-center md:h-8 md:w-8" aria-label={`Delete ${x.name}`} onClick={() => removeChart(x)}><Trash2 className="h-3.5 w-3.5" /></button>
            </span>
          ))}
          {b && <Button variant="outline" size="sm" className="h-11 md:h-8" onClick={() => { setRectifyRequested(true); scrollTo("rectification"); }}>Birth-time rectification</Button>}
          <Button asChild variant="outline" size="sm" className="h-11 md:h-8"><Link to="/rectified">Saved rectified times</Link></Button>
          <Button variant="outline" size="sm" className="h-11 md:h-8" onClick={() => setAdding((a) => !a)}>{adding ? "Cancel" : "+ New chart"}</Button>
        </div>
      )}
      {(!b || adding) && <div className="mb-10"><BirthForm onDone={(rectify) => { setAdding(false); setPreview(null); setRectifyRequested(rectify); }} /></div>}
      {c && b && (
        <div className="space-y-10">
          <div id="chart-preview" className="scroll-mt-24 space-y-4">
            {candidate && <div className="flex flex-wrap items-center justify-between gap-3 border-y border-primary/40 py-3" role="status">
              <p className="text-sm text-primary">Candidate preview · {candidate.label} · {candidate.date} at {candidate.time} <span className="text-muted-foreground">— saved time: {b.timeUnknown ? "unknown" : b.time}</span></p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" className="h-11 md:h-8" onClick={() => { if (candidate) applyTime(candidate, candidate.label, candidate.origin); }}>Apply as birth time</Button>
                <Button size="sm" className="h-11 md:h-8" variant="outline" onClick={() => setPreview(null)}>Back to recorded</Button>
                <Button size="sm" className="h-11 md:h-8" variant="ghost" onClick={() => scrollTo("rectification")}>Compare candidates</Button>
              </div>
            </div>}
          <div className="grid gap-8 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)]">
            <div className="glass flex items-center justify-center rounded-2xl p-2 sm:p-4"><ChartWheel chart={c} /></div>
            <div className="glass min-w-0 rounded-2xl p-4 sm:p-5">
              {c.timeUnknown ? <p className="mb-4 text-sm text-muted-foreground">Without a birth time, the Ascendant, Midheaven, houses and Moon aspects are left out. Positions are for noon, so degrees can shift slightly. Birth-time rectification below can suggest times to explore.</p> :
              <div className="mb-4 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="House system">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">House system</span>
                {HOUSE_SYSTEMS.map((h) => (
                  <button key={h.id} role="radio" aria-checked={system === h.id} onClick={() => setSystem(h.id)}
                    className={`min-h-11 rounded-full border px-4 py-1 text-sm transition-colors md:min-h-8 md:px-3 ${system === h.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>{h.label}</button>
                ))}
              </div>}
              {c.houseFallback && <p className="mb-3 text-xs text-destructive">Placidus can't be calculated this close to the poles, so Equal House is shown.</p>}
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs uppercase tracking-widest text-primary"><th className="pb-2">Point</th><th className="pb-2">Position</th>{!c.timeUnknown && <th className="pb-2">House</th>}</tr></thead>
                <tbody>
                  {c.positions.map((p) => (
                    <tr key={p.key} className="border-t border-border">
                      <td className="py-2">{PLANETS.find((x) => x.key === p.key)?.glyph} {p.key}</td>
                      <td>{placementLabel(p)} {p.retro && p.key !== "North Node" && <span className="text-destructive">℞</span>}</td>
                      {!c.timeUnknown && <td>{p.house}</td>}
                    </tr>
                  ))}
                  {!c.timeUnknown && <><tr className="border-t border-border"><td className="py-2">ASC Ascendant</td><td>{fmtLon(c.asc)}</td><td>1</td></tr>
                  <tr className="border-t border-border"><td className="py-2">MC Midheaven</td><td>{fmtLon(c.mc)}</td><td>—</td></tr></>}
                </tbody>
              </table>
              <div className="mt-4 grid grid-cols-2 gap-1 text-xs text-muted-foreground sm:grid-cols-4">{c.houses.map((h, i) => <span key={i}>{ordinal(i + 1)}: {fmtLon(h)}</span>)}</div>
              <EngineNote className="mt-3" year={Number((shown ?? b).date.slice(0, 4))} />
              <p className="mt-1 text-xs text-muted-foreground">Tropical zodiac · {c.timeUnknown ? "" : `${c.houseSystem === "placidus" ? "Placidus" : "Equal House"} cusps · `} The interpretations are symbolic readings, not measurements.</p>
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
              {[...(c.timeUnknown ? [] : [{ key: "Ascendant", lon: c.asc, house: 1, signs: undefined }]), ...c.positions].map((p) => {
                const sign = Math.floor(p.lon / 30);
                const special = ["Chiron", "Uranus", "Neptune", "Pluto"].includes(p.key);
                return (
                  <div key={p.key} className={`glass rounded-2xl p-5 ${special ? "ring-1 ring-amethyst/50" : ""}`}>
                    <p className="text-xs uppercase tracking-widest text-primary">{p.key} in {(p.signs ?? [sign]).map((x) => SIGNS[x].name).join(" or ")}{p.house ? ` · ${ordinal(p.house)} house` : ""}</p>
                    <p className="mt-2 text-sm leading-relaxed">
                      {p.key === "Ascendant" ? `You meet the world as ${SIGNS[sign].archetype}; this is the doorway through which your soul incarnates — the house of self, body and the mask of emergence.` : (p.signs ?? [sign]).map((x) => placementReading(p.key as never, x, p.house)).join(" Or: ")}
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
