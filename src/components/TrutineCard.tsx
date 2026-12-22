import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fitLabel, syzygyCandidates, trutineCandidates, type SyzygyCandidates, type TrutineCandidates } from "@/lib/trutine";
import type { BirthData } from "@/lib/astro";
import { fmtLon, norm } from "@/lib/astro";
import type { RectificationOrigin } from "@/lib/rectified";

type Col = { key: string; label: string; r: { date: string; time: string; shiftMin: number; error: number; asc: number; mc: number; pole: string } | null };
type Row = { label: string; value: (c: NonNullable<Col["r"]>) => React.ReactNode };

function Compare({ title, intro, cols, rows, b, onPreview, onApply, saved, note, limit }: { title: string; intro: string; cols: Col[]; rows: Row[]; b: { date: string }; limit: number; saved: { date: string; time: string }; onApply: (r: NonNullable<Col["r"]>, label: string) => void; onPreview: (r: NonNullable<Col["r"]>, label: string) => void; note: string }) {
  return (
    <div className="min-w-0">
      <h3 className="font-display text-xl text-primary">{title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{intro}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead><tr className="text-left text-xs uppercase tracking-widest text-primary"><th className="pb-2 pr-3 font-normal">Factor</th>{cols.map((c) => <th key={c.key} className="pb-2 pr-3">{c.label}</th>)}</tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="py-2 pr-3 text-muted-foreground">Birth time</td>{cols.map((c) => <td key={c.key} className="pr-3">{c.r ? <><span className="font-display text-lg">{c.r.time}</span> <span className="text-xs text-muted-foreground">{c.r.shiftMin === 0 ? "recorded" : `${c.r.shiftMin > 0 ? "+" : ""}${c.r.shiftMin} min`}</span>{c.r.date !== b.date && <div className="text-xs text-muted-foreground">{c.r.date}</div>}</> : "—"}</td>)}</tr>
            {rows.map((row) => <tr key={row.label} className="border-t border-border"><td className="py-2 pr-3 text-muted-foreground">{row.label}</td>{cols.map((c) => <td key={c.key} className="pr-3">{c.r ? row.value(c.r) : "—"}</td>)}</tr>)}
            <tr className="border-t border-border"><td className="py-2 pr-3 text-muted-foreground">Fit</td>{cols.map((c) => <td key={c.key} className="pr-3">{c.r ? <><span className={c.r.error < 1 ? "text-primary" : "text-muted-foreground"}>{fitLabel(c.r.error)}</span> <span className="text-xs text-muted-foreground">{c.r.error.toFixed(2)}°</span>{Math.abs(c.r.shiftMin) === limit && <div className="text-xs text-muted-foreground">At search limit</div>}</> : "—"}</td>)}</tr>
            <tr className="border-t border-border"><td className="py-2 pr-3" />{cols.map((c) => <td key={c.key} className="py-2 pr-3">{c.r && <div className="flex flex-col items-start gap-2">
              <Button size="sm" variant="outline" aria-label={`Preview ${c.label.toLowerCase()} ${title}`} onClick={() => { if (c.r) onPreview(c.r, `${title} · ${c.label}`); }}>Preview {c.r.time}</Button>
              <Button size="sm" disabled={c.r.date === saved.date && c.r.time === saved.time} aria-label={`Apply ${c.label.toLowerCase()} ${title}`} onClick={() => { if (c.r) onApply(c.r, `${title} · ${c.label}`); }}>{c.r.date === saved.date && c.r.time === saved.time ? "Saved time" : `Apply ${c.r.time}`}</Button>
            </div>}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs italic text-muted-foreground">{note}</p>
    </div>
  );
}

const deg = (x: number) => <>{fmtLon(x)} <span className="text-xs text-muted-foreground">{x.toFixed(2)}°</span></>;

export function TrutineCard({ b, initialOpen = false, onPreview, onApply, onReset }: { b: BirthData; initialOpen?: boolean; onApply: (r: { date: string; time: string }, label: string, origin?: RectificationOrigin) => void; onPreview: (r: { date: string; time: string }, label: string, origin?: RectificationOrigin) => void; onReset: () => void }) {
  type Method = "both" | "syzygy" | "epoch";
  const [method, setMethod] = useState<Method>("both");
  const [date, setDate] = useState(b.date);
  const [time, setTime] = useState(b.time);
  const [windowMin, setWindowMin] = useState(120);
  const [res, setRes] = useState<{ epoch: TrutineCandidates | null; syz: SyzygyCandidates | null; date: string; time: string; windowMin: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const run = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) { toast.error("Please set a birth date and starting time."); return; }
    if (busy) return;
    onReset();
    setRes(null);
    setBusy(true);
    setTimeout(() => {
      try {
        const input = { date, time, lat: b.lat, lon: b.lon, tz: b.tz };
        setRes({ epoch: method !== "syzygy" ? trutineCandidates(input, windowMin) : null, syz: method !== "epoch" ? syzygyCandidates(input, windowMin) : null, date, time, windowMin });
      }
      catch { toast.error("Could not calculate candidates. Please check your birth details."); }
      finally { setBusy(false); }
    }, 30);
  };
  useEffect(() => {
    if (initialOpen) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOpen]);
  const cols = <T extends Col["r"]>(x: { earlier: T; recorded: T; later: T }): Col[] => [
    { key: "earlier", label: "Earlier", r: x.earlier }, { key: "recorded", label: "Recorded", r: x.recorded }, { key: "later", label: "Later", r: x.later },
  ];
  const tz = { timeZone: b.tz, year: "numeric", month: "short", day: "numeric" } as const;
  return (
    <section className="glass rounded-2xl p-5">
      <h2 className="font-display text-2xl">Birth-time rectification</h2>
      <p className="mt-1 text-sm text-muted-foreground">Choose a method, confirm the birth date and starting time, then run the full search minute by minute. Judge each candidate yourself.</p>
      <form onSubmit={(e) => { e.preventDefault(); run(); }} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Method</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Rectification method">
            {([["both", "Both side by side"], ["syzygy", "Trutine of Hermes · syzygy"], ["epoch", "Prenatal epoch"]] as const).map(([id, label]) => (
              <Button key={id} variant={method === id ? "default" : "outline"} disabled={busy} type="button" role="radio" aria-checked={method === id} onClick={() => setMethod(id)}
                className={`min-h-9 rounded-full border px-3 py-1 text-sm transition-colors ${method === id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>{label}</Button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5"><Label htmlFor="rect-date">Birth date</Label><Input id="rect-date" type="date" required disabled={busy} value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="rect-time">Starting time (recorded)</Label><Input id="rect-time" type="time" required disabled={busy} value={time} onChange={(e) => setTime(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="rect-window">Search range</Label>
          <select disabled={busy} id="rect-window" value={windowMin} onChange={(e) => setWindowMin(Number(e.target.value))} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
            {[30, 60, 120, 180, 240].map((m) => <option key={m} value={m} className="bg-popover">± {m >= 60 ? `${m / 60} h` : `${m} min`}</option>)}
          </select>
        </div>
        <div className="flex items-end"><Button type="submit" className="w-full" disabled={busy}>{busy ? "Searching the sky…" : "Run rectification"}</Button></div>
      </form>
      <p className="mt-2 text-xs text-muted-foreground">Place: {b.place}. Previews use these settings; your saved chart changes only when you apply a time.</p>
      {res && (
        <div className="mt-5 space-y-8">
          <p className="text-xs text-muted-foreground">Results for {res.date} from {res.time}, searched ± {res.windowMin} minutes.</p>
          {res.syz && <Compare title="Trutine of Hermes · prenatal syzygy" b={res} limit={res.windowMin} saved={b} onApply={(r, label) => onApply(r, label, res)} onPreview={(r, label) => onPreview(r, label, res)}
            intro={res.syz?.recorded ? `Preceding ${res.syz.recorded.syzygy.kind} on ${res.syz.recorded.syzygy.date.toLocaleDateString("en-GB", tz)} at ${fmtLon(res.syz.recorded.syzygy.lon)}. The rising or setting degree should meet it.` : "The degree of the preceding New or Full Moon should fall on the rising or setting degree."}
            cols={cols(res.syz)}
            rows={[
              { label: "Syzygy degree", value: (r) => deg((r as never as { syzygy: { lon: number } }).syzygy.lon) },
              { label: "Rising", value: (r) => deg(r.asc) },
              { label: "Setting", value: (r) => deg(norm(r.asc + 180)) },
              { label: "Midheaven", value: (r) => deg(r.mc) },
              { label: "Matched angle", value: (r) => r.pole },
            ]}
            note="Simplified animodar: at a Full Moon it uses the luminary above the horizon at birth. It does not apply Ptolemy's further adjustment by the ruling planet." />}
          {res.epoch && <Compare title="Prenatal epoch · conception Moon" b={res} limit={res.windowMin} saved={b} onApply={(r, label) => onApply(r, label, res)} onPreview={(r, label) => onPreview(r, label, res)}
            intro="The Moon near 273 days before birth should sit on the natal rising or setting degree, and the natal Moon on the conception horizon."
            cols={cols(res.epoch)}
            rows={[
              { label: "Conception", value: (r) => (r as never as { conception: Date }).conception.toLocaleDateString("en-GB", tz) },
              { label: "Moon at conception", value: (r) => deg((r as never as { conceptionMoon: number }).conceptionMoon) },
              { label: "Rising", value: (r) => deg(r.asc) },
              { label: "Midheaven", value: (r) => deg(r.mc) },
              { label: "Matched angle", value: (r) => r.pole },
            ]}
            note="Simplified Sepharial–Bailey epoch with a fixed ~273-day gestation; it does not apply the full irregular-gestation rules." />}
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" onClick={onReset}>Back to recorded</Button>
            <p className="text-xs text-muted-foreground">Best fit on each side, not confirmed birth times. A smaller mismatch alone cannot establish the correct time — check the Midheaven against your life events.</p>
          </div>
        </div>
      )}
    </section>
  );
}
