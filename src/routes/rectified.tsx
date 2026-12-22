import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageTitle } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { useRectifiedTimes } from "@/lib/store";
import { deleteRectified, type RectifiedTime } from "@/lib/rectified";
import { fmtLon, norm } from "@/lib/astro";
import { fitLabel } from "@/lib/trutine";

export const Route = createFileRoute("/rectified")({
  head: () => ({ meta: [
    { title: "Rectified Times — Archetype Astrology" },
    { name: "description", content: "Review saved birth-time rectifications with Trutine of Hermes and prenatal epoch calculations." },
    { property: "og:title", content: "Rectified Times — Archetype Astrology" },
    { property: "og:description", content: "Your saved rectified birth times, rising degrees, Midheaven and method-by-method angular fits." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: RectifiedPage,
});

function Breakdown({ record }: { record: RectifiedTime }) {
  const syz = record.syzygy;
  const epoch = record.epoch;
  const instant = (value: string) => new Date(value).toLocaleString("en-GB", { timeZone: record.chart.tz, dateStyle: "medium", timeStyle: "short" });
  const degree = (value: number) => `${fmtLon(value)} (${value.toFixed(2)}°)`;
  const rows = [
    ["Prenatal event", syz ? `${syz.kind} · ${instant(syz.instant)}` : "No candidate", epoch ? `Estimated conception · ${instant(epoch.instant)}` : "No candidate"],
    ["Lunar / syzygy degree", syz ? degree(syz.lon) : "—", epoch ? degree(epoch.moon) : "—"],
    ["Rising", syz ? degree(syz.asc) : "—", epoch ? degree(epoch.asc) : "—"],
    ["Setting", syz ? degree(norm(syz.asc + 180)) : "—", epoch ? degree(norm(epoch.asc + 180)) : "—"],
    ["Midheaven", syz ? degree(syz.mc) : "—", epoch ? degree(epoch.mc) : "—"],
    ["Matched angle", syz?.pole ?? "—", epoch?.pole ?? "—"],
    ["Angular mismatch", syz ? `${syz.error.toFixed(2)}° · ${fitLabel(syz.error)}` : "—", epoch ? `${epoch.error.toFixed(2)}° · ${fitLabel(epoch.error)}` : "—"],
  ];
  return <div className="mt-5 overflow-x-auto">
    <table className="w-full min-w-[600px] text-left text-sm">
      <caption className="sr-only">Method breakdowns for {record.chart.time}</caption>
      <thead><tr className="text-primary"><th className="pb-3 pr-4">Factor</th><th className="pb-3 pr-4">Trutine · prenatal syzygy</th><th className="pb-3">Epoch · conception Moon</th></tr></thead>
      <tbody>{rows.map(([label, syzValue, epochValue]) => <tr key={label} className="border-t border-border"><th scope="row" className="py-3 pr-4 font-normal text-muted-foreground">{label}</th><td className="py-3 pr-4">{syzValue}</td><td className="py-3">{epochValue}</td></tr>)}</tbody>
    </table>
  </div>;
}

function RectifiedPage() {
  const [records, setRecords, ready] = useRectifiedTimes();
  const [deleting, setDeleting] = useState<string | null>(null);
  if (!ready) return null;
  return <div>
    <PageTitle eyebrow="Your chosen birth moments" title="Rectified">
      Saved in this browser. Each time retains both method breakdowns; these are candidate fits, not confirmed birth times.
    </PageTitle>
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">{records.length} saved {records.length === 1 ? "time" : "times"}</p>
      <Button asChild variant="outline"><Link to="/chart">Compare birth times</Link></Button>
    </div>
    {records.length === 0 ? <div className="border-y border-border py-12 text-center">
      <h2 className="font-display text-3xl">No rectified times saved yet</h2>
      <p className="mx-auto mt-3 max-w-lg text-muted-foreground">Apply a candidate from your natal chart to keep its calculation here. Previously applied times did not include a history record.</p>
      <Button asChild className="mt-6"><Link to="/chart">Open natal chart</Link></Button>
    </div> : <div className="space-y-8">{records.map((record) => <article key={record.id} className="glass min-w-0 rounded-lg p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-widest text-primary">{record.chart.name}</p>
          <h2 className="mt-2 font-display text-3xl">{record.chart.date} · {record.chart.time}</h2>
          <p className="mt-2 break-words text-sm text-muted-foreground">{record.chart.place} · {record.chart.tz} · {record.houseSystem === "placidus" ? "Placidus" : "Equal House"}</p>
          <p className="mt-2 text-sm text-primary">{record.label}</p>
        </div>
        <Button size="icon" variant="ghost" aria-label={`Delete rectified time ${record.chart.time}`} title="Delete this saved time" onClick={() => setDeleting(record.id)}><Trash2 className="h-4 w-4" /></Button>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Starting time: {record.origin.date} at {record.origin.time} · Search ±{record.origin.windowMin} min · Saved {new Date(record.savedAt).toLocaleDateString("en-GB")}</p>
      <Breakdown record={record} />
      <p className="mt-4 text-xs text-muted-foreground">Trutine uses simplified prenatal syzygy without the ruling-planet adjustment. Epoch estimates conception near 273 days before birth. MC is for your own life-event comparison, not part of the fit score.</p>
      {deleting === record.id && <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
        <p className="text-sm">Delete this history entry? Your natal chart will not change.</p>
        <Button variant="destructive" size="sm" onClick={() => { try { setRecords((items) => deleteRectified(items, record.id)); setDeleting(null); } catch { toast.error("Your browser could not delete this entry. Please try again."); } }}>Delete entry</Button>
        <Button variant="outline" size="sm" onClick={() => setDeleting(null)}>Cancel</Button>
      </div>}
    </article>)}</div>}
  </div>;
}
