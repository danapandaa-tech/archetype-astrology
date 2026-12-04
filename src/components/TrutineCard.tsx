import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fitLabel, syzygyCandidates, trutineCandidates, type SyzygyCandidates, type TrutineCandidates } from "@/lib/trutine";
import type { BirthData } from "@/lib/astro";
import { fmtLon, norm } from "@/lib/astro";

type Col = { key: string; label: string; r: { date: string; time: string; shiftMin: number; error: number; asc: number; mc: number; pole: string } | null };
type Row = { label: string; value: (c: NonNullable<Col["r"]>) => React.ReactNode };

function Compare({ title, intro, cols, rows, b, onPreview, note }: { title: string; intro: string; cols: Col[]; rows: Row[]; b: BirthData; onPreview: (r: NonNullable<Col["r"]>, label: string) => void; note: string }) {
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
            <tr className="border-t border-border"><td className="py-2 pr-3 text-muted-foreground">Fit</td>{cols.map((c) => <td key={c.key} className="pr-3">{c.r ? <><span className={c.r.error < 1 ? "text-primary" : "text-muted-foreground"}>{fitLabel(c.r.error)}</span> <span className="text-xs text-muted-foreground">{c.r.error.toFixed(2)}°</span>{Math.abs(c.r.shiftMin) === 120 && <div className="text-xs text-muted-foreground">At search limit</div>}</> : "—"}</td>)}</tr>
            <tr className="border-t border-border"><td className="py-2 pr-3" />{cols.map((c) => <td key={c.key} className="py-2 pr-3">{c.r && <Button size="sm" variant="outline" aria-label={`Preview ${c.label.toLowerCase()} ${title}`} onClick={() => { if (c.r) onPreview(c.r, `${title} · ${c.label}`); }}>Preview {c.r.time}</Button>}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs italic text-muted-foreground">{note}</p>
    </div>
  );
}

const deg = (x: number) => <>{fmtLon(x)} <span className="text-xs text-muted-foreground">{x.toFixed(2)}°</span></>;

export function TrutineCard({ b, initialOpen = false, onPreview, onReset }: { b: BirthData; initialOpen?: boolean; onPreview: (r: { date: string; time: string }, label: string) => void; onReset: () => void }) {
  const [res, setRes] = useState<{ epoch: TrutineCandidates; syz: SyzygyCandidates } | null>(null);
  const [busy, setBusy] = useState(false);
  const run = () => {
    setBusy(true);
    setTimeout(() => {
      try { setRes({ epoch: trutineCandidates(b), syz: syzygyCandidates(b) }); }
      catch { toast.error("Could not calculate candidates. Please check your birth details."); }
      finally { setBusy(false); }
    }, 30);
  };
  useEffect(() => {
    if (initialOpen) run();
    // This card is remounted whenever the saved birth moment changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOpen]);
  const cols = <T extends Col["r"]>(x: { earlier: T; recorded: T; later: T }): Col[] => [
    { key: "earlier", label: "Earlier", r: x.earlier }, { key: "recorded", label: "Recorded", r: x.recorded }, { key: "later", label: "Later", r: x.later },
  ];
  const tz = { timeZone: b.tz, year: "numeric", month: "short", day: "numeric" } as const;
  return (
    <section className="glass rounded-2xl p-5">
      <h2 className="font-display text-2xl">Birth-time rectification</h2>
      <p className="mt-1 text-sm text-muted-foreground">Two traditional techniques, compared side by side within two hours of your recorded time. Judge each candidate yourself.</p>
      {res === null && <Button className="mt-4" variant="outline" onClick={run} disabled={busy}>{busy ? "Searching the sky…" : "Compare candidate times"}</Button>}
      {res && (
        <div className="mt-5 space-y-8">
          <Compare title="Trutine of Hermes · prenatal syzygy" b={b} onPreview={onPreview}
            intro={res.syz.recorded ? `Preceding ${res.syz.recorded.syzygy.kind} on ${res.syz.recorded.syzygy.date.toLocaleDateString("en-GB", tz)} at ${fmtLon(res.syz.recorded.syzygy.lon)}. The rising or setting degree should meet it.` : "The degree of the preceding New or Full Moon should fall on the rising or setting degree."}
            cols={cols(res.syz)}
            rows={[
              { label: "Syzygy degree", value: (r) => deg((r as never as { syzygy: { lon: number } }).syzygy.lon) },
              { label: "Rising", value: (r) => deg(r.asc) },
              { label: "Setting", value: (r) => deg(norm(r.asc + 180)) },
              { label: "Midheaven", value: (r) => deg(r.mc) },
              { label: "Matched angle", value: (r) => r.pole },
            ]}
            note="Simplified animodar: at a Full Moon it uses the luminary above the horizon at birth. It does not apply Ptolemy's further adjustment by the ruling planet." />
          <Compare title="Prenatal epoch · conception Moon" b={b} onPreview={onPreview}
            intro="The Moon near 273 days before birth should sit on the natal rising or setting degree, and the natal Moon on the conception horizon."
            cols={cols(res.epoch)}
            rows={[
              { label: "Conception", value: (r) => (r as never as { conception: Date }).conception.toLocaleDateString("en-GB", tz) },
              { label: "Moon at conception", value: (r) => deg((r as never as { conceptionMoon: number }).conceptionMoon) },
              { label: "Rising", value: (r) => deg(r.asc) },
              { label: "Midheaven", value: (r) => deg(r.mc) },
              { label: "Matched angle", value: (r) => r.pole },
            ]}
            note="Simplified Sepharial–Bailey epoch with a fixed ~273-day gestation; it does not apply the full irregular-gestation rules." />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" onClick={onReset}>Back to recorded</Button>
            <p className="text-xs text-muted-foreground">Best fit on each side, not confirmed birth times. A smaller mismatch alone cannot establish the correct time — check the Midheaven against your life events.</p>
          </div>
        </div>
      )}
    </section>
  );
}
