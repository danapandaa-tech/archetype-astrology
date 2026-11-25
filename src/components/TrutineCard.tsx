import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { trutineCandidates, type TrutineCandidates, type TrutineResult } from "@/lib/trutine";
import { useCharts } from "@/lib/store";
import type { BirthData } from "@/lib/astro";
import { fmtLon } from "@/lib/astro";

export function TrutineCard({ b }: { b: BirthData }) {
  const [, setCharts] = useCharts();
  const [res, setRes] = useState<TrutineCandidates | null>(null);
  const [busy, setBusy] = useState(false);
  const run = () => {
    setBusy(true);
    setTimeout(() => {
      try { setRes(trutineCandidates(b)); }
      catch { toast.error("Could not calculate candidates. Please check your birth details."); }
      finally { setBusy(false); }
    }, 30);
  };
  const apply = (r: TrutineResult) => {
    setCharts((cs) => cs.map((c) => (c.id === b.id ? { ...c, date: r.date, time: r.time } : c)));
    setRes(null);
    toast.success(`Birth time set to ${r.time}.`);
  };
  return (
    <section className="glass rounded-2xl p-5">
      <h2 className="font-display text-2xl">Trutine of Hermes</h2>
      <p className="mt-1 text-sm text-muted-foreground">Compare earlier and later birth-time candidates from a simplified Moon–Ascendant calculation, within two hours of your recorded time.</p>
      {res === null && <Button className="mt-4" variant="outline" onClick={run} disabled={busy}>{busy ? "Searching the sky…" : "Rectify my birth time"}</Button>}
      {res && (
        <div className="mt-4 space-y-2 text-sm">
          <p>Recorded time: <span className="text-primary">{b.time}</span> · {b.date}{res.recorded && ` · angular mismatch ${res.recorded.error.toFixed(2)}°`}</p>
          <div className="grid gap-4 py-3 sm:grid-cols-2">
            {(["earlier", "later"] as const).map((side) => {
              const r = res[side];
              const label = side === "earlier" ? "Earlier" : "Later";
              return <div key={side} className="min-w-0 space-y-2 border-l border-border pl-4">
                <h3 className="font-display text-xl text-primary">{label} candidate</h3>
                {r ? <>
                  <p><span className="font-display text-2xl">{r.time}</span> <span className="text-muted-foreground">({r.shiftMin > 0 ? "+" : ""}{r.shiftMin} min)</span></p>
                  {r.date !== b.date && <p>On {r.date}</p>}
                  <p className="text-muted-foreground">Rising {fmtLon(r.asc)} · angular mismatch {r.error.toFixed(2)}°</p>
                  <p className="text-muted-foreground">Estimated conception: {r.conception.toLocaleDateString("en-GB", { timeZone: b.tz, year: "numeric", month: "short", day: "numeric" })}</p>
                  {r.error > 1 && <p className="text-xs text-muted-foreground">Weak fit: more than 1° mismatch.</p>}
                  {Math.abs(r.shiftMin) === 120 && <p className="text-xs text-muted-foreground">At the search limit; the best fit may lie beyond this window.</p>}
                  <Button variant="outline" onClick={() => apply(r)}>Use {side} time</Button>
                </> : <p className="text-muted-foreground">No candidate could be calculated on this side.</p>}
              </div>;
            })}
          </div>
          <div className="flex gap-2 pt-1">
            <Button variant="ghost" onClick={() => setRes(null)}>Keep recorded time</Button>
          </div>
          <p className="text-xs italic text-muted-foreground">Best fit on each side, not two confirmed birth times. This simplified version assumes conception near 273 days before birth at your birthplace; it does not apply the full traditional gestation rules. A smaller mismatch alone cannot establish the correct time.</p>
        </div>
      )}
    </section>
  );
}
