import { FIT_BANDS, fitLabel, fmtError, type Fit } from "@/lib/trutine";

const TONE: Record<Fit, string> = {
  Exact: "border-primary bg-primary text-primary-foreground",
  Close: "border-primary text-primary",
  Moderate: "border-nebula/60 text-nebula",
  Weak: "border-border text-muted-foreground",
};

export function FitBadge({ error }: { error: number }) {
  const fit = fitLabel(error);
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE[fit]}`}
    >
      {fit}
    </span>
  );
}

export function FitLegend() {
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      Fit labels:{" "}
      {FIT_BANDS.map((band) => `${band.label} under ${band.below}° (${band.below * 60}′)`).join(
        " · ",
      )}{" "}
      · Weak beyond that. They grade the angle, not the certainty of the time.
    </p>
  );
}

export const FitError = ({ error }: { error: number }) => (
  <span className="whitespace-nowrap tabular-nums">{fmtError(error)}</span>
);
