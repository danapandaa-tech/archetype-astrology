/** States where the numbers come from. Chiron's source depends on the birth year. */
export function EngineNote({ year, className = "" }: { year?: number; className?: string }) {
  const approximate = year !== undefined && (year < 1900 || year >= 2100);
  return (
    <p className={`text-xs leading-relaxed text-muted-foreground ${className}`}>
      Computed in your browser with astronomy-engine. Chiron is{" "}
      {approximate
        ? "an orbital approximation (about 1–2°) outside 1900–2100"
        : "interpolated from NASA JPL Horizons data"}
      .
    </p>
  );
}
