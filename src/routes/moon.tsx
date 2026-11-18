import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/SiteHeader";
import { MoonCard } from "@/components/MoonCard";
import { PHASES } from "@/lib/astro";

export const Route = createFileRoute("/moon")({
  head: () => ({ meta: [{ title: "Lunar Phase Tracker — Archetype Astrology" }, { name: "description", content: "Real-time moon phase with ritual prompts and meditations for every lunar stage." }, { property: "og:title", content: "Lunar Phase Tracker — Archetype Astrology" }, { property: "og:description", content: "Real-time moon phase with ritual prompts and meditations for every lunar stage." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Moon,
});

function Moon() {
  return (
    <div className="space-y-8">
      <PageTitle eyebrow="The lunar clock" title="Moon Phase & Ritual">Track the Moon in real time and align your inner work with her eight faces.</PageTitle>
      <MoonCard />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PHASES.map((p) => (
          <div key={p.name} className="glass rounded-2xl p-5">
            <p className="text-3xl">{p.emoji}</p>
            <h2 className="mt-2 font-display text-xl">{p.name}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{p.ritual}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
