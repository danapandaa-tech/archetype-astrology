import { createFileRoute, Link } from "@tanstack/react-router";
import { YearAhead } from "@/components/YearAhead";
import mark from "@/assets/oracle-mark.png";
import { TodayCard } from "@/components/TodayCard";
import { useActiveChart, useHouseSystem, useProfile } from "@/lib/store";
import { computeChart, fmtLon, placementLabel, SIGNS } from "@/lib/astro";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Archetype Astrology — Your chart is a field of potential" }, { name: "description", content: "A depth-psychology astrology companion for natal charts, Chiron, quantum transits, dreams and reflection." }, { property: "og:title", content: "Archetype Astrology — Your chart is a field of potential" }, { property: "og:description", content: "A depth-psychology astrology companion for natal charts, Chiron, quantum transits, dreams and reflection." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { property: "og:url", content: "https://archetype-astrology.lovable.app/" }, { property: "og:image", content: "https://archetype-astrology.lovable.app/og-image.jpg" }, { name: "twitter:image", content: "https://archetype-astrology.lovable.app/og-image.jpg" }] }),
  component: Home,
});

const MODULES = [
  { to: "/chart", t: "Natal Chart", d: "Sun, Moon, Rising, houses and aspects, computed in your browser with astronomy-engine." },
  { to: "/transits", t: "Quantum Transits", d: "See which planets are moving across your natal chart today." },
  { to: "/chiron", t: "Chiron Sanctuary", d: "Reflect on a sensitive part of your story through Chiron’s symbolism." },
  { to: "/dreams", t: "Dream Interpreter", d: "Log dreams and decode Shadow, Anima/Animus and Self symbols." },
  { to: "/archetypes", t: "Archetype Discovery", d: "Map your dominant archetypes and shadow tendencies." },
  { to: "/journal", t: "Quantum Journal", d: "Daily reflections woven with the lunar cycle." },
] as const;

function Home() {
  const { chart } = useActiveChart();
  const [system] = useHouseSystem();
  const [profile] = useProfile();
  const c = useMemo(() => (chart ? computeChart(chart, system) : null), [chart, system]);
  const big3 = c && [
    ...c.positions.slice(0, 2).map((p) => ({ k: p.key as string, sign: p.sign, label: placementLabel(p), unsure: (p.signs?.length ?? 1) > 1 })),
    ...(c.timeUnknown ? [] : [{ k: "Rising", sign: Math.floor(c.asc / 30), label: fmtLon(c.asc), unsure: false }]),
  ];
  return (
    <div className="space-y-12">
      <section className="grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="text-iridescent flex flex-wrap gap-x-2 gap-y-1 text-xs uppercase"><span className="whitespace-nowrap">Depth psychology</span><span aria-hidden>·</span><span className="whitespace-nowrap">Transpersonal astrology</span></p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] md:text-7xl">
            {profile.name ? <>Welcome home, <span className="gold-breath font-semibold italic">{profile.name}</span>.</> : <>Your chart is a <span className="gold-breath font-semibold italic">field of potential</span>.</>}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Explore your birth chart, follow the Moon and look for patterns in your dreams. Bring a question you keep coming back to, or simply see where your Sun and Moon fall.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild className="h-auto rounded-full px-6 py-3"><Link to="/chart">{chart ? "Open my chart" : "Explore my free chart"}</Link></Button>
            <Button asChild variant="outline" className="h-auto rounded-full px-6 py-3"><Link to="/astrologer">Ask the Astrologer</Link></Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            No sign-in needed for your chart or the demo. Unsure of your birth time? You can start without it.
          </p>
          {big3 && (
            <div className="mt-8 flex flex-wrap gap-3">
              {big3.map(({ k, sign, label, unsure }) => (
                <div key={k} className="glass rounded-xl px-4 py-2 text-sm"><span className="text-muted-foreground">{k}</span> <span className="font-display text-lg">{unsure ? "" : `${SIGNS[sign].glyph} `}{label}</span></div>
              ))}
            </div>
          )}
        </div>
        <img src={mark} alt="Golden crescent cradling an amethyst eye above the Chiron glyph" width={816} height={816} className="mx-auto w-72 drop-shadow-[0_0_60px_var(--amethyst)] md:w-96" />
      </section>
      <TodayCard />
      <YearAhead chart={c} />
      <section aria-labelledby="reading-options" className="glass rounded-2xl p-6 sm:p-8">
        <h2 id="reading-options" className="font-display text-3xl">What can I explore for free?</h2>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-display text-xl text-primary">On this device</h3>
            <p className="mt-2 text-sm text-muted-foreground">Create your chart, keep a journal or try five demo chat reflections per day. Demo replies come from a written library. Saved charts, dreams and chats stay in this browser, even after sign-out.</p>
          </div>
          <div>
            <h3 className="font-display text-xl text-primary">With Google sign-in</h3>
            <p className="mt-2 text-sm text-muted-foreground">When available, choose Live for up to three free AI requests a day across chat and dreams. Each message or dream interpretation counts. Shared networks share the same limit. The daily pool of 50 requests resets at midnight UTC.</p>
            <Link className="mt-3 inline-block underline underline-offset-4" to="/dreams">Explore a dream</Link>
          </div>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link to="/rectified" className="glass group rounded-2xl p-6 ring-1 ring-primary/40 transition-transform hover:-translate-y-1 sm:col-span-2 lg:col-span-3">
          <h2 className="font-display text-3xl group-hover:text-primary">Birth-time rectification</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Unsure of your birth time? Compare candidate times by two traditional methods, with every angular error in plain sight. It opens with a worked example.</p>
        </Link>
        {MODULES.map((m) => (
          <Link key={m.to} to={m.to} className="glass group rounded-2xl p-6 transition-transform hover:-translate-y-1">
            <h2 className="font-display text-2xl group-hover:text-primary">{m.t}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{m.d}</p>
          </Link>
        ))}
      </section>
      <section id="about" className="max-w-2xl space-y-4 pb-4">
        <h2 className="font-display text-3xl">About Archetype</h2>
        <p className="leading-relaxed">I’m Dana. I created Archetype for the moments when you catch yourself repeating an old pattern and wonder what else is possible. I hope your chart gives you a question worth sitting with, or the words to begin a conversation with someone you love.</p>
        <svg role="img" aria-label="Dana" viewBox="0 0 174 70" className="h-16 w-40 text-primary" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <g transform="rotate(-6 87 35)">
            <path d="M6 32C13 9 61 -1 62 21S23 58 12 48C8 43 20 38 30 39M36 11Q24 27 18 51"/>
            <path d="M73 34C69 23 52 42 57 47C61 51 72 37 76 31C70 46 71 53 88 33L82 48C106 18 103 34 100 41S103 53 117 35M130 34C126 24 110 42 114 47S131 35 133 31C124 55 140 46 163 29"/>
            <path strokeWidth="1.3" d="M16 63Q75 48 158 56Q137 56 126 61"/>
          </g>
        </svg>
      </section>
    </div>
  );
}
