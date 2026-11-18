import { useEffect, useState } from "react";
import { lunarPhase } from "@/lib/astro";

export function MoonCard({ compact = false }: { compact?: boolean }) {
  const [m, setM] = useState<ReturnType<typeof lunarPhase> | null>(null);
  useEffect(() => {
    const tick = () => setM(lunarPhase(new Date()));
    tick();
    const t = setInterval(tick, 60000);
    return () => clearInterval(t);
  }, []);
  if (!m) return <div className="glass h-48 animate-pulse rounded-2xl" />;
  const pct = Math.round(m.illum * 100);
  return (
    <div className="glass rounded-2xl p-6">
      <div className="flex items-center gap-5">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-muted shadow-[0_0_40px_-5px_var(--gold)]">
          <div className="absolute inset-0 rounded-full bg-primary" style={{ clipPath: m.angle < 180 ? `inset(0 0 0 ${100 - pct}%)` : `inset(0 ${100 - pct}% 0 0)` }} />
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-primary">Lunar phase · live</p>
          <p className="font-display text-3xl">{m.phase.emoji} {m.phase.name}</p>
          <p className="text-sm text-muted-foreground">{pct}% illuminated · Moon in {m.moonSign.name} {m.moonSign.glyph}</p>
        </div>
      </div>
      {!compact && (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div><p className="text-xs uppercase tracking-widest text-primary">Ritual prompt</p><p className="mt-1 text-sm leading-relaxed">{m.phase.ritual}</p></div>
          <div><p className="text-xs uppercase tracking-widest text-primary">Meditation</p><p className="mt-1 text-sm leading-relaxed">{m.phase.meditation}</p></div>
          <p className="text-xs text-muted-foreground md:col-span-2">
            Next new moon {m.nextNew?.toLocaleDateString(undefined, { month: "short", day: "numeric" })} · next full moon {m.nextFull?.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
          </p>
        </div>
      )}
    </div>
  );
}
