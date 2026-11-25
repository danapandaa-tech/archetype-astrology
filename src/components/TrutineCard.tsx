import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { rectifyTrutine, type TrutineResult } from "@/lib/trutine";
import { useCharts } from "@/lib/store";
import type { BirthData } from "@/lib/astro";
import { fmtLon } from "@/lib/astro";

export function TrutineCard({ b }: { b: BirthData }) {
  const [, setCharts] = useCharts();
  const [res, setRes] = useState<TrutineResult | null | "none">(null);
  const [busy, setBusy] = useState(false);
  const run = () => {
    setBusy(true);
    setTimeout(() => { setRes(rectifyTrutine(b) ?? "none"); setBusy(false); }, 30);
  };
  const apply = (r: TrutineResult) => {
    setCharts((cs) => cs.map((c) => (c.id === b.id ? { ...c, date: r.date, time: r.time } : c)));
    setRes(null);
    toast.success(`Birth time set to ${r.time}.`);
  };
  return (
    <section className="glass rounded-2xl p-5">
      <h2 className="font-display text-2xl">Trutine of Hermes</h2>
      <p className="mt-1 text-sm text-muted-foreground">Not sure of your birth time? This classical method links the Moon at conception to your Rising sign, and searches two hours either side of the time you gave.</p>
      {res === null && <Button className="mt-4" variant="outline" onClick={run} disabled={busy}>{busy ? "Searching the sky…" : "Rectify my birth time"}</Button>}
      {res === "none" && <p className="mt-4 text-sm">No fitting time was found nearby. Keep your recorded time.</p>}
      {res && res !== "none" && (
        <div className="mt-4 space-y-2 text-sm">
          <p>Suggested time: <span className="font-display text-xl text-primary">{res.time}</span> {res.date !== b.date && `on ${res.date}`} <span className="text-muted-foreground">({res.shiftMin >= 0 ? "+" : ""}{res.shiftMin} min)</span></p>
          <p className="text-muted-foreground">Rising {fmtLon(res.asc)} · conception around {res.conception.toDateString()} · fit within {res.error.toFixed(1)}°</p>
          <div className="flex gap-2 pt-1">
            <Button onClick={() => apply(res)}>Use this time</Button>
            <Button variant="ghost" onClick={() => setRes(null)}>Keep mine</Button>
          </div>
          <p className="text-xs italic text-muted-foreground">A traditional technique, simplified. Treat it as a hint, not a certainty.</p>
        </div>
      )}
    </section>
  );
}
