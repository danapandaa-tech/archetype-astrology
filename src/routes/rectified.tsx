import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageTitle } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { EngineNote } from "@/components/EngineNote";
import { FitBadge, FitError } from "@/components/FitBadge";
import { TrutineCard } from "@/components/TrutineCard";
import { useActiveChart, useRectifiedTimes } from "@/lib/store";
import { deleteRectified, type RectifiedTime } from "@/lib/rectified";
import { fmtLon, norm, type BirthData } from "@/lib/astro";
import { useApplyTime } from "@/lib/use-apply-time";

/** Invented birth data, chosen because its candidates cover all four fit labels. */
const EXAMPLE: BirthData = { id: "example", name: "Example", date: "1988-04-14", time: "20:20", place: "New York, United States", lat: 40.71, lon: -74.01, tz: "America/New_York", createdAt: 0 };

export const Route = createFileRoute("/rectified")({
  head: () => ({ meta: [
    { title: "Birth-Time Rectification — Archetype Astrology" },
    { name: "description", content: "Compare candidate birth times by Trutine of Hermes and prenatal epoch, with every angular error shown in degrees and arcminutes." },
    { property: "og:title", content: "Birth-Time Rectification — Archetype Astrology" },
    { property: "og:description", content: "Candidate birth times with syzygy, rising degree, Midheaven and method-by-method angular fits, computed in your browser." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: RectifiedPage,
});

function Breakdown({ record }: { record: RectifiedTime }) {
  const syz = record.syzygy;
  const epoch = record.epoch;
  const instant = (value: string) => new Date(value).toLocaleString("en-GB", { timeZone: record.chart.tz, dateStyle: "medium", timeStyle: "short" });
  const degree = (value: number) => `${fmtLon(value)} (${value.toFixed(2)}°)`;
  const fit = (error: number) => <span className="flex flex-wrap items-center gap-2"><FitError error={error} /><FitBadge error={error} /></span>;
  const rows: [string, React.ReactNode, React.ReactNode][] = [
    ["Prenatal event", syz ? `${syz.kind} · ${instant(syz.instant)}` : "No candidate", epoch ? `Estimated epoch · ${instant(epoch.instant)}` : "No candidate"],
    ["Lunar / syzygy degree", syz ? degree(syz.lon) : "—", epoch ? degree(epoch.moon) : "—"],
    ["Rising", syz ? degree(syz.asc) : "—", epoch ? degree(epoch.asc) : "—"],
    ["Setting", syz ? degree(norm(syz.asc + 180)) : "—", epoch ? degree(norm(epoch.asc + 180)) : "—"],
    ["Midheaven", syz ? degree(syz.mc) : "—", epoch ? degree(epoch.mc) : "—"],
    ["Matched angle", syz?.pole ?? "—", epoch?.pole ?? "—"],
    ["Angular error", syz ? fit(syz.error) : "—", epoch ? fit(epoch.error) : "—"],
  ];
  return (
    <table role="table" className="mt-5 block w-full text-left text-sm md:table">
      <caption className="sr-only">Method breakdowns for {record.chart.time}</caption>
      <thead role="rowgroup" className="block md:table-header-group">
        <tr role="row" className="grid grid-cols-2 gap-x-4 text-primary md:table-row">
          <th role="columnheader" className="sr-only pb-3 pr-4 md:not-sr-only md:table-cell md:pb-3 md:pr-4">Factor</th>
          <th role="columnheader" className="pb-3 md:pr-4">Trutine · prenatal syzygy</th>
          <th role="columnheader" className="pb-3">Epoch · conception Moon</th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="block md:table-row-group">
        {rows.map(([label, syzValue, epochValue]) => (
          <tr key={label} role="row" className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-border py-3 md:table-row md:py-0">
            <th role="rowheader" scope="row" className="col-span-2 font-normal text-muted-foreground md:py-3 md:pr-4">{label}</th>
            <td role="cell" className="min-w-0 md:py-3 md:pr-4">{syzValue}</td>
            <td role="cell" className="min-w-0 md:py-3">{epochValue}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function RectifiedPage() {
  const [records, setRecords, ready] = useRectifiedTimes();
  const { chart, ready: chartReady } = useActiveChart();
  const applyTime = useApplyTime();
  const [deleting, setDeleting] = useState<string | null>(null);
  if (!ready || !chartReady) return null;
  return <div>
    <PageTitle eyebrow="Candidate birth times" title="Rectification">
      When a birth time is uncertain, two traditional rules can suggest where to look. Each suggestion comes with its angular error, so you can see how well it fits.
    </PageTitle>
    <EngineNote className="-mt-4 mb-8" year={chart ? Number(chart.date.slice(0, 4)) : undefined} />
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      {chart
        ? <p className="text-sm text-muted-foreground">Searching around <span className="text-foreground">{chart.name}</span> · {chart.date} {chart.timeUnknown ? "from noon, because the birth time is unknown" : `at ${chart.time}`}</p>
        : <p className="max-w-xl text-sm text-muted-foreground"><span className="mr-2 rounded-full border border-primary px-2.5 py-0.5 text-xs text-primary">Example</span>Invented birth data, picked to show every fit label. Cast your own chart to search around your birth time.</p>}
      <Button asChild variant={chart ? "outline" : "default"} className="h-11 md:h-9"><Link to="/chart">{chart ? "Open natal chart" : "Use my birth details"}</Link></Button>
    </div>
    {chart
      ? <TrutineCard key={chart.id} b={chart} initialOpen onApply={(r, label, origin) => { applyTime(chart, r, label, origin); }} />
      : <TrutineCard key="example" b={EXAMPLE} initialOpen />}
    <div className="mb-4 mt-12 flex flex-wrap items-baseline justify-between gap-3">
      <h2 className="font-display text-3xl">Saved times</h2>
      <p className="text-sm text-muted-foreground">{records.length} saved {records.length === 1 ? "time" : "times"} in this browser</p>
    </div>
    {records.length === 0 ? <div className="border-y border-border py-8 text-center">
      <p className="mx-auto max-w-lg text-muted-foreground">{chart ? "Apply a candidate above to keep it here with both method breakdowns." : "Once you apply a candidate to your own chart, it is kept here with both method breakdowns."}</p>
    </div> : <div className="space-y-8">{records.map((record) => <article key={record.id} className="glass min-w-0 rounded-lg p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-widest text-primary">{record.chart.name}</p>
          <h3 className="mt-2 font-display text-3xl">{record.chart.date} · {record.chart.time}</h3>
          <p className="mt-2 break-words text-sm text-muted-foreground">{record.chart.place} · {record.chart.tz} · {record.houseSystem === "placidus" ? "Placidus" : "Equal House"}</p>
          <p className="mt-2 text-sm text-primary">{record.label}</p>
        </div>
        <Button size="icon" variant="ghost" className="h-11 w-11 shrink-0" aria-label={`Delete rectified time ${record.chart.time}`} title="Delete this saved time" onClick={() => setDeleting(record.id)}><Trash2 className="h-4 w-4" /></Button>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Starting time: {record.origin.date} at {record.origin.time} · Search ±{record.origin.windowMin} min · Saved {new Date(record.savedAt).toLocaleDateString("en-GB")}</p>
      <Breakdown record={record} />
      <p className="mt-4 text-xs text-muted-foreground">Candidate fits, not confirmed birth times. The syzygy method leaves out the ruling-planet adjustment, and the epoch assumes about 273 days. The Midheaven is there to compare with your life events and is not part of the fit.</p>
      {deleting === record.id && <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
        <p className="text-sm">Delete this history entry? Your natal chart will not change.</p>
        <Button variant="destructive" size="sm" onClick={() => { try { setRecords((items) => deleteRectified(items, record.id)); setDeleting(null); } catch { toast.error("Your browser could not delete this entry. Please try again."); } }}>Delete entry</Button>
        <Button variant="outline" size="sm" onClick={() => setDeleting(null)}>Cancel</Button>
      </div>}
    </article>)}</div>}
  </div>;
}
