import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageTitle, NeedChart } from "@/components/SiteHeader";
import { EngineNote } from "@/components/EngineNote";
import { MoonCard } from "@/components/MoonCard";
import { computeChart, fmtLon, PLANETS, planetPositions, transitAspects } from "@/lib/astro";
import { QUANTUM_FRAME } from "@/lib/interpret";
import { useActiveChart, useHouseSystem } from "@/lib/store";

export const Route = createFileRoute("/transits")({
  head: () => ({ meta: [{ title: "Quantum Transits — Archetype Astrology" }, { name: "description", content: "Today's planetary transits to your natal chart, read as a probability horizon of potentials." }, { property: "og:title", content: "Quantum Transits — Archetype Astrology" }, { property: "og:description", content: "Today's planetary transits to your natal chart, read as a probability horizon of potentials." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Transits,
});

function Transits() {
  const { chart, ready } = useActiveChart();
  const [system] = useHouseSystem();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); }, []);
  // Derive transits synchronously from the current chart so they never lag behind it.
  const data = useMemo(() => {
    if (!now) return null;
    return { now: planetPositions(now), t: chart ? transitAspects(computeChart(chart, system), now) : null };
  }, [chart, system, now]);
  if (!ready || !data) return null;
  return (
    <div className="space-y-8">
      <PageTitle eyebrow="Probability horizon" title="Quantum Transits">
        The sky today does not fix your fate — it describes which potentials are energized. Your awareness chooses which ones collapse into lived reality.
      </PageTitle>
      <MoonCard compact />
      <section className="glass rounded-2xl p-5">
        <h2 className="mb-3 font-display text-2xl">The sky right now</h2>
        <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3 lg:grid-cols-4">
          {data.now.map((p) => (
            <div key={p.key} className="rounded-lg bg-muted px-3 py-2">{PLANETS.find((x) => x.key === p.key)?.glyph} {p.key} <span className="text-muted-foreground">{fmtLon(p.lon)}{p.retro && p.key !== "North Node" ? " ℞" : ""}</span></div>
          ))}
        </div>
        <EngineNote className="mt-3" />
      </section>
      {!chart || !data.t ? <NeedChart /> : (
        <section>
          <h2 className="mb-4 font-display text-3xl">Active potentials for {chart.name}</h2>
          {data.t.aspects.length === 0 && <p className="text-muted-foreground">A quiet field today — a fertile time for stillness and integration.</p>}
          <div className="grid gap-4 md:grid-cols-2">
            {data.t.aspects.map((a, i) => (
              <div key={i} className={`glass rounded-2xl p-5 ${["Uranus", "Neptune", "Pluto", "Chiron"].includes(a.transit.key) ? "ring-1 ring-amethyst/50" : ""}`}>
                <p className="text-xs uppercase tracking-widest text-primary">{a.type} · orb {a.orb.toFixed(1)}°</p>
                <p className="mt-1 font-display text-xl">Transit {a.transit.key} → natal {a.natal}</p>
                <p className="mt-2 text-sm leading-relaxed">{QUANTUM_FRAME[a.type]}</p>
                <p className="mt-2 text-sm text-muted-foreground">{a.transit.key} ({PLANETS.find((x) => x.key === a.transit.key)?.theme}) is activating your natal {a.natal}. Observe where this theme already lives in your body and relationships today.</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
