import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { PageTitle, NeedChart } from "@/components/SiteHeader";
import { computeChart, placementLabel, ASPECTS, transitAspects } from "@/lib/astro";
import { CHIRON_SIGN, CHIRON_HOUSE, CHIRON_PRACTICES, ASPECT_MEANING, ordinal } from "@/lib/interpret";
import { useActiveChart, useHouseSystem } from "@/lib/store";

export const Route = createFileRoute("/chiron")({
  head: () => ({ meta: [{ title: "Chiron Healing Sanctuary — Archetype Astrology" }, { name: "description", content: "Explore your Chiron placement: the sacred wound, its childhood roots and the healing gift it becomes." }, { property: "og:title", content: "Chiron Healing Sanctuary — Archetype Astrology" }, { property: "og:description", content: "Explore your Chiron placement: the sacred wound, its childhood roots and the healing gift it becomes." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Chiron,
});

function Chiron() {
  const { chart, ready } = useActiveChart();
  const [system] = useHouseSystem();
  const c = useMemo(() => (chart ? computeChart(chart, system) : null), [chart, system]);
  if (!ready) return null;
  const ch = c?.positions.find((p) => p.key === "Chiron");
  const asp = c?.aspects.filter((a) => a.a === "Chiron" || a.b === "Chiron") ?? [];
  const transits = c ? transitAspects(c).aspects.filter((a) => a.natal === "Chiron" || a.transit.key === "Chiron") : [];
  return (
    <div className="space-y-8">
      <PageTitle eyebrow="⚷ The wounded healer" title="Chiron Healing Sanctuary">
        Chiron, the centaur healer who could not heal himself, marks where we were hurt beyond repair — and where we become medicine for others.
      </PageTitle>
      {!c || !ch ? <NeedChart /> : (
        <>
          <div className="glass rounded-2xl p-8">
            <p className="text-xs uppercase tracking-widest text-primary">Your Chiron</p>
            <p className="mt-1 font-display text-4xl">{placementLabel(ch)}{ch.house ? ` · ${ordinal(ch.house)} house` : ""} {ch.retro && "℞"}</p>
            {(ch.signs ?? [ch.sign]).map((sign) => <p key={sign} className="mt-4 leading-relaxed">{CHIRON_SIGN[sign]}</p>)}
            <p className="mt-3 leading-relaxed text-muted-foreground">{ch.house ? CHIRON_HOUSE[ch.house] : "Chiron's house needs a birth time, so it is left out here."}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[{ t: "Childhood wounding", d: "Recall the earliest moment you felt this wound. Who was present? What did you decide about yourself? That decision, not the event, is the knot to loosen." },
              { t: "The descent", d: "Chiron asks you to feel what was frozen. Healing is not erasure — it is the wound becoming conscious, held and witnessed." },
              { t: "Gift transmutation", d: "The scar becomes a lens. You recognize this pain instantly in others — and can offer what you never received." }].map((x) => (
              <div key={x.t} className="glass rounded-2xl p-5"><h2 className="font-display text-xl">{x.t}</h2><p className="mt-2 text-sm text-muted-foreground">{x.d}</p></div>
            ))}
          </div>
          {asp.length > 0 && (
            <section><h2 className="mb-3 font-display text-2xl">Chiron's natal conversations</h2>
              <div className="grid gap-3 md:grid-cols-2">{asp.map((a, i) => (
                <div key={i} className="glass rounded-xl p-4 text-sm"><p className="font-display text-lg">{a.a} {ASPECTS.find((x) => x.name === a.type)?.glyph} {a.b} <span className="text-xs text-muted-foreground">orb {a.orb.toFixed(1)}°</span></p><p className="text-muted-foreground">These {ASPECT_MEANING[a.type]}</p></div>
              ))}</div>
            </section>
          )}
          {transits.length > 0 && (
            <section className="glass rounded-2xl p-5"><h2 className="font-display text-2xl">Chiron is active now</h2>
              <ul className="mt-2 space-y-1 text-sm">{transits.map((a, i) => <li key={i}>Transit {a.transit.key} {a.type} natal {a.natal} · {a.orb.toFixed(1)}°</li>)}</ul>
            </section>
          )}
          <section className="glass rounded-2xl p-6">
            <h2 className="font-display text-2xl">Integration practices</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">{CHIRON_PRACTICES.map((p) => <li key={p}>{p}</li>)}</ol>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/journal" className="rounded-full bg-primary px-5 py-2 text-sm text-primary-foreground">Journal on this</Link>
              <Link to="/astrologer" className="rounded-full border border-border px-5 py-2 text-sm">Go deeper with the Astrologer</Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
