import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FitBadge, FitError, FitLegend } from "@/components/FitBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fmtLon, norm, zonedToUtc, type BirthData } from "@/lib/astro";
import type { RectificationOrigin } from "@/lib/rectified";
import {
  fitLabel,
  fmtError,
  syzygyCandidates,
  trutineCandidates,
  type SyzygyCandidates,
  type SyzygyResult,
  type TrutineCandidates,
  type TrutineResult,
} from "@/lib/trutine";

type Method = "both" | "syzygy" | "epoch";
type Candidate = SyzygyResult | TrutineResult;
type Entry<T extends Candidate> = { label: string; r: T | null };
type Pick = (
  r: { date: string; time: string },
  label: string,
  origin?: RectificationOrigin,
) => void;
type Results = {
  epoch: TrutineCandidates | null;
  syz: SyzygyCandidates | null;
} & RectificationOrigin;

const SYZYGY = "Trutine of Hermes · prenatal syzygy";
const EPOCH = "Prenatal epoch · conception Moon";

const entries = <T extends Candidate>(x: {
  earlier: T | null;
  recorded: T | null;
  later: T | null;
}): Entry<T>[] => [
  { label: "Earlier", r: x.earlier },
  { label: "Starting time", r: x.recorded },
  { label: "Later", r: x.later },
];
const closest = <T extends Candidate>(list: Entry<T>[]) =>
  list.reduce<T | null>((best, { r }) => (r && (!best || r.error < best.error) ? r : best), null);
const shift = (min: number) =>
  min === 0 ? "as entered" : `${min > 0 ? "+" : "−"}${Math.abs(min)} min`;
const matched = (r: Candidate) => fmtLon(r.pole === "Ascendant" ? r.asc : norm(r.asc + 180));

/** One table cell. Below `md` each row becomes a card, so the column name is repeated inside the cell. */
function Cell({
  name,
  wide,
  children,
}: {
  name: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <td
      role="cell"
      className={`min-w-0 md:table-cell md:py-3 md:pr-4 md:align-top ${wide ? "col-span-2" : ""}`}
    >
      <span
        aria-hidden
        className="mb-0.5 block text-[0.7rem] uppercase tracking-widest text-muted-foreground md:hidden"
      >
        {name}
      </span>
      {children}
    </td>
  );
}

function CandidateTable<T extends Candidate>({
  title,
  intro,
  note,
  target,
  list,
  res,
  saved,
  onPreview,
  onApply,
}: {
  title: string;
  intro: string;
  note: string;
  res: Results;
  saved: { date: string; time: string };
  list: Entry<T>[];
  target: { name: string; value: (r: T) => React.ReactNode };
  onPreview?: Pick;
  onApply?: Pick;
}) {
  const best = closest(list);
  const heads = [
    "Candidate",
    target.name,
    "Matched angle",
    "Midheaven",
    "Angular error",
    "Fit",
    ...(onPreview || onApply ? ["Use it"] : []),
  ];
  return (
    <div className="min-w-0">
      <h3 className="font-display text-2xl text-primary">{title}</h3>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{intro}</p>
      {/* Explicit roles keep table semantics when the mobile layout changes `display`. */}
      <table role="table" className="mt-4 block w-full text-sm md:table">
        <caption className="sr-only">Candidate times by {title}</caption>
        <thead role="rowgroup" className="sr-only md:not-sr-only md:table-header-group">
          <tr role="row" className="text-left text-xs uppercase tracking-widest text-primary">
            {heads.map((head) => (
              <th key={head} role="columnheader" scope="col" className="pb-2 pr-4 font-normal">
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block space-y-3 md:table-row-group">
          {list.map(({ label, r }) => {
            if (!r)
              return (
                <tr
                  key={label}
                  role="row"
                  className="block rounded-xl border border-border p-4 md:table-row md:rounded-none md:border-0 md:border-t"
                >
                  <td role="cell" colSpan={heads.length} className="text-muted-foreground md:py-3">
                    {label}: no candidate in this range.
                  </td>
                </tr>
              );
            const isSaved = r.date === saved.date && r.time === saved.time;
            return (
              <tr
                key={label}
                role="row"
                className={`grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border p-4 md:table-row md:rounded-none md:border-0 md:border-t md:border-border ${r === best ? "border-primary/60 bg-primary/5" : "border-border"}`}
              >
                <Cell name={label} wide>
                  <span className="font-display text-2xl leading-none">{r.time}</span>{" "}
                  <span className="whitespace-nowrap text-xs text-muted-foreground">
                    <span className="hidden md:inline">{label} · </span>
                    {shift(r.shiftMin)}
                  </span>
                  {r.date !== res.date && (
                    <span className="block text-xs text-muted-foreground">{r.date}</span>
                  )}
                  {r === best && <span className="block text-xs text-primary">Smallest error</span>}
                  {r.shiftMin !== 0 && Math.abs(r.shiftMin) === res.windowMin && (
                    <span className="block text-xs text-muted-foreground">At search limit</span>
                  )}
                </Cell>
                <Cell name={target.name}>{target.value(r)}</Cell>
                <Cell name="Matched angle">
                  {matched(r)}
                  <span className="block text-xs text-muted-foreground">{r.pole}</span>
                </Cell>
                <Cell name="Midheaven">{fmtLon(r.mc)}</Cell>
                <Cell name="Angular error">
                  <FitError error={r.error} />
                </Cell>
                <Cell name="Fit" wide={!onPreview && !onApply}>
                  <FitBadge error={r.error} />
                </Cell>
                {(onPreview || onApply) && (
                  <td role="cell" className="col-span-2 md:table-cell md:py-3">
                    <div className="flex gap-2 md:flex-col md:items-start">
                      {onPreview && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-11 flex-1 md:h-8 md:flex-none"
                          aria-label={`Preview ${label.toLowerCase()} ${title}`}
                          onClick={() => onPreview(r, `${title} · ${label}`, res)}
                        >
                          Preview {r.time}
                        </Button>
                      )}
                      {onApply && (
                        <Button
                          size="sm"
                          className="h-11 flex-1 md:h-8 md:flex-none"
                          disabled={isSaved}
                          aria-label={`Apply ${label.toLowerCase()} ${title}`}
                          onClick={() => onApply(r, `${title} · ${label}`, res)}
                        >
                          {isSaved ? "Saved time" : `Apply ${r.time}`}
                        </Button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-3 max-w-3xl text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function SyzygySummary({ res, tz }: { res: Results & { syz: SyzygyCandidates }; tz: string }) {
  const list = entries(res.syz);
  const best = closest(list);
  if (!best)
    return (
      <p className="text-sm text-muted-foreground">
        No syzygy candidate was found in this range. Try a wider search.
      </p>
    );
  const { kind, date } = best.syzygy;
  const days = (zonedToUtc(res.date, res.time, tz).getTime() - date.getTime()) / 86400000;
  const points = [
    ...new Map(list.flatMap(({ r }) => (r ? [[r.syzygy.luminary, r.syzygy.lon] as const] : []))),
  ];
  const facts = [
    {
      name: "Last lunation before birth",
      value: kind,
      detail: `${date.toLocaleString("en-GB", { timeZone: tz, dateStyle: "medium", timeStyle: "short" })} · ${days.toFixed(1)} days before`,
    },
    {
      name: "Syzygy degree",
      value: points.map(([, lon]) => fmtLon(lon)).join(" / "),
      detail:
        kind === "New Moon"
          ? "Sun and Moon together"
          : `${points.map(([body]) => body).join(" or ")}, ${points.length > 1 ? "whichever is" : "the light"} above the horizon at birth`,
    },
    {
      name: "Smallest error",
      value: `${best.time} · ${fitLabel(best.error)}`,
      detail: `${fmtError(best.error)} from the ${best.pole}`,
    },
  ];
  return (
    <dl
      aria-label="Syzygy summary"
      className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3"
    >
      {facts.map((fact) => (
        <div key={fact.name} className="bg-popover p-4">
          <dt className="text-xs uppercase tracking-widest text-primary">{fact.name}</dt>
          <dd className="mt-1 font-display text-2xl leading-tight">{fact.value}</dd>
          <dd className="mt-1 text-xs text-muted-foreground">{fact.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Omit `onApply` for a read-only example and `onPreview` where there is no chart wheel to redraw. */
export function TrutineCard({
  b,
  initialOpen = false,
  onPreview,
  onApply,
  onReset,
}: {
  b: BirthData;
  initialOpen?: boolean;
  onApply?: Pick;
  onPreview?: Pick;
  onReset?: () => void;
}) {
  const [method, setMethod] = useState<Method>("both");
  const [date, setDate] = useState(b.date);
  const [time, setTime] = useState(b.time);
  const [windowMin, setWindowMin] = useState(120);
  const [res, setRes] = useState<Results | null>(null);
  const [busy, setBusy] = useState(false);
  const run = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
      toast.error("Please set a birth date and starting time.");
      return;
    }
    if (busy) return;
    onReset?.();
    setRes(null);
    setBusy(true);
    setTimeout(() => {
      try {
        const input = { date, time, lat: b.lat, lon: b.lon, tz: b.tz };
        setRes({
          epoch: method !== "syzygy" ? trutineCandidates(input, windowMin) : null,
          syz: method !== "epoch" ? syzygyCandidates(input, windowMin) : null,
          date,
          time,
          windowMin,
        });
      } catch {
        toast.error("Could not calculate candidates. Please check your birth details.");
      } finally {
        setBusy(false);
      }
    }, 30);
  };
  useEffect(() => {
    if (initialOpen) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOpen]);
  const shared = { saved: b.timeUnknown ? { date: "", time: "" } : b, onPreview, onApply };
  return (
    <section className="glass rounded-2xl p-4 sm:p-6">
      <h2 className="font-display text-3xl">Birth-time rectification</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        Tests every minute around your starting time against two traditional rules, then shows the
        smallest angular error on each side. Every result is a candidate fit for you to weigh.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
        className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <div className="col-span-2 space-y-1.5 lg:col-span-4">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Method</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Rectification method">
            {(
              [
                ["both", "Both side by side"],
                ["syzygy", "Trutine of Hermes · syzygy"],
                ["epoch", "Prenatal epoch"],
              ] as const
            ).map(([id, label]) => (
              <Button
                key={id}
                variant={method === id ? "default" : "outline"}
                disabled={busy}
                type="button"
                role="radio"
                aria-checked={method === id}
                onClick={() => setMethod(id)}
                className={`min-h-11 rounded-full border px-4 py-1 text-sm transition-colors md:min-h-9 ${method === id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="rect-date">Birth date</Label>
          <Input
            id="rect-date"
            type="date"
            required
            disabled={busy}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-11 min-w-0 md:h-9"
          />
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="rect-time">Starting time</Label>
          <Input
            id="rect-time"
            type="time"
            required
            disabled={busy}
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="h-11 min-w-0 md:h-9"
          />
        </div>
        <div className="col-span-2 space-y-1.5 sm:col-span-1">
          <Label htmlFor="rect-window">Search range</Label>
          <select
            disabled={busy}
            id="rect-window"
            value={windowMin}
            onChange={(e) => setWindowMin(Number(e.target.value))}
            className="h-11 w-full rounded-md border border-input bg-transparent px-3 text-base md:h-9 md:text-sm"
          >
            {[30, 60, 120, 180, 240].map((m) => (
              <option key={m} value={m} className="bg-popover">
                ± {m >= 60 ? `${m / 60} h` : `${m} min`}
              </option>
            ))}
          </select>
        </div>
        <div className="col-span-2 flex items-end sm:col-span-1">
          <Button type="submit" className="h-11 w-full md:h-9" disabled={busy}>
            {busy ? "Searching the sky…" : "Run rectification"}
          </Button>
        </div>
      </form>
      <p className="mt-3 text-xs text-muted-foreground">
        Place: {b.place}.{" "}
        {onApply
          ? "Your saved chart changes only when you apply a time."
          : "This is an example, so nothing is saved."}
      </p>
      {res && (
        <div className="mt-6 space-y-8" aria-live="polite">
          <p className="text-sm text-muted-foreground">
            Results for {res.date} from {res.time}, searched ± {res.windowMin} minutes.
          </p>
          {res.syz && <SyzygySummary res={{ ...res, syz: res.syz }} tz={b.tz} />}
          <FitLegend />
          {res.syz && (
            <CandidateTable
              title={SYZYGY}
              res={res}
              list={entries(res.syz)}
              {...shared}
              intro="The degree of the last New or Full Moon before birth should meet the rising or setting degree. The error is the gap between them."
              target={{
                name: "Syzygy degree",
                value: (r) => (
                  <>
                    {fmtLon(r.syzygy.lon)}
                    <span className="block text-xs text-muted-foreground">
                      {r.syzygy.kind === "New Moon" ? "Sun and Moon" : r.syzygy.luminary}
                    </span>
                  </>
                ),
              }}
              note="Simplified animodar: at a Full Moon it uses the light above the horizon at birth. It does not apply Ptolemy's further adjustment by the ruling planet."
            />
          )}
          {res.epoch && (
            <CandidateTable
              title={EPOCH}
              res={res}
              list={entries(res.epoch)}
              {...shared}
              intro="Near 273 days before birth, the Moon is placed on the natal rising or setting degree. The error is how far the natal Moon then falls from the horizon of that moment."
              target={{
                name: "Estimated epoch",
                value: (r) => (
                  <>
                    {r.conception.toLocaleDateString("en-GB", {
                      timeZone: b.tz,
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                    <span className="block text-xs text-muted-foreground">
                      Moon {fmtLon(r.conceptionMoon)}
                    </span>
                  </>
                ),
              }}
              note="Simplified Sepharial–Bailey epoch with a fixed ~273-day gestation. It does not apply the full irregular-gestation rules, and it does not date an actual conception."
            />
          )}
          <div className="rounded-xl border border-border p-4 text-sm">
            <p className="font-medium">
              These are candidate fits. The math measures angles; it cannot confirm a birth time.
            </p>
            <p className="mt-1 text-muted-foreground">
              The rising degree moves about 1° every four minutes, so a wide search often finds a
              small error by chance. Weigh each Midheaven against your own life events, and give a
              birth certificate the last word.
            </p>
            {onReset && (
              <Button variant="outline" className="mt-3 h-11 md:h-9" onClick={onReset}>
                Back to recorded
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
