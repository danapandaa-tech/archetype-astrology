import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { MoonCard } from "@/components/MoonCard";
import { computeChart, PLANETS, transitAspects } from "@/lib/astro";
import { QUANTUM_FRAME } from "@/lib/interpret";
import { dailyPrompt, resonantTransit } from "@/lib/today";
import { useActiveChart, useHouseSystem } from "@/lib/store";

/** Home "Today" card: the closest transit to your chart plus the lunar ritual. */
export function TodayCard() {
  const { chart } = useActiveChart();
  const [system] = useHouseSystem();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); }, []);
  const top = useMemo(() => (now && chart ? resonantTransit(transitAspects(computeChart(chart, system), now).aspects) : null), [now, chart, system]);
  return (
    <section aria-label="Today" className="space-y-3">
      <p className="text-xs uppercase tracking-[0.3em] text-primary">Today{now ? ` · ${now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}` : ""}</p>
      {chart && now && (
        <Link to="/transits" className="glass block rounded-2xl p-6 transition-transform hover:-translate-y-0.5">
          {top ? (
            <>
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Most resonant to your Chiron & Big Three · {top.type} · orb {top.orb.toFixed(1)}°</p>
              <p className="mt-1 font-display text-2xl">{PLANETS.find((x) => x.key === top.transit.key)?.glyph} Transit {top.transit.key} → natal {top.natal}</p>
              <p className="mt-2 text-sm leading-relaxed">{dailyPrompt(top).line} {QUANTUM_FRAME[top.type]}</p>
              <p className="mt-3 border-l-2 border-primary/60 pl-3 font-display text-lg italic">{dailyPrompt(top).question}</p>
            </>
          ) : <p className="font-display text-2xl">No tight transits to your Chiron or Big Three today — a fertile time for stillness and integration.</p>}
          <p className="mt-3 text-sm text-primary">See all of today's potentials →</p>
        </Link>
      )}
      <MoonCard />
    </section>
  );
}
