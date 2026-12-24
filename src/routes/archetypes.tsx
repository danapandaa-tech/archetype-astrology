import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageTitle } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ARCHETYPES, QUIZ, scoreQuiz, type ArchetypeKey, type QuizResult } from "@/lib/archetypes";
import { uid, useQuizResults } from "@/lib/store";

export const Route = createFileRoute("/archetypes")({
  head: () => ({ meta: [{ title: "Archetype Discovery — Archetype Astrology" }, { name: "description", content: "An interactive quiz mapping your dominant psychological archetypes and shadow tendencies." }, { property: "og:title", content: "Archetype Discovery — Archetype Astrology" }, { property: "og:description", content: "An interactive quiz mapping your dominant psychological archetypes and shadow tendencies." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Archetypes,
});

function Profile({ r }: { r: QuizResult }) {
  const max = Math.max(...Object.values(r.scores), 1);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {r.dominant.map((k, i) => (
          <div key={k} className={`glass rounded-2xl p-6 ${i === 0 ? "ring-1 ring-primary" : ""}`}>
            <p className="text-xs uppercase tracking-widest text-primary">{i === 0 ? "Dominant" : i === 1 ? "Secondary" : "Tertiary"} · {ARCHETYPES[k].sign}</p>
            <h3 className="mt-1 font-display text-3xl">The {k}</h3>
            <p className="mt-2 text-sm">{ARCHETYPES[k].gift}</p>
          </div>
        ))}
      </div>
      <div className="glass rounded-2xl p-6 ring-1 ring-amethyst/50">
        <p className="text-xs uppercase tracking-widest text-amethyst">Shadow tendency</p>
        <h3 className="mt-1 font-display text-2xl">The {r.shadowLead} in shadow</h3>
        <p className="mt-2 text-sm">{ARCHETYPES[r.shadowLead].shadow}</p>
        <p className="mt-2 text-sm text-muted-foreground">Integration: {ARCHETYPES[r.shadowLead].practice}</p>
      </div>
      <div className="glass space-y-2 rounded-2xl p-6">
        {(Object.keys(ARCHETYPES) as ArchetypeKey[]).map((k) => (
          <div key={k} className="flex items-center gap-3 text-sm"><span className="w-24">{k}</span><Progress value={(r.scores[k] / max) * 100} className="h-2" /></div>
        ))}
      </div>
    </div>
  );
}

function Archetypes() {
  const [results, setResults] = useQuizResults();
  const [answers, setAnswers] = useState<number[]>([]);
  const [taking, setTaking] = useState(false);
  const step = answers.length;
  const choose = (i: number) => {
    const next = [...answers, i];
    if (next.length === QUIZ.length) {
      setResults((rs) => [{ id: uid(), date: Date.now(), ...scoreQuiz(next) }, ...rs]);
      setTaking(false); setAnswers([]);
    } else setAnswers(next);
  };
  return (
    <div className="space-y-8">
      <PageTitle eyebrow="Spiritual profile" title="Archetype Discovery">Twelve questions to map the archetypal powers that move through you — and the shadows that follow.</PageTitle>
      {taking ? (
        <div className="glass mx-auto max-w-2xl rounded-2xl p-8">
          <Progress value={(step / QUIZ.length) * 100} className="mb-6 h-1.5" />
          <p className="text-xs uppercase tracking-widest text-primary">Question {step + 1} of {QUIZ.length}</p>
          <h2 className="mt-2 font-display text-3xl">{QUIZ[step].q}</h2>
          <div className="mt-6 grid gap-3">
            {QUIZ[step].options.map((o, i) => (
              <button key={o.label} onClick={() => choose(i)} className="rounded-xl border border-border px-5 py-4 text-left transition-colors hover:border-primary hover:bg-secondary">{o.label}</button>
            ))}
          </div>
        </div>
      ) : (
        <Button onClick={() => setTaking(true)}>{results.length ? "Retake the quiz" : "Begin the quiz"}</Button>
      )}
      {!taking && results[0] && <Profile r={results[0]} />}
      {!taking && results.length > 1 && (
        <div className="glass rounded-2xl p-5 text-sm"><h2 className="mb-2 font-display text-xl">Past results</h2>
          {results.slice(1).map((r) => <p key={r.id} className="text-muted-foreground">{new Date(r.date).toLocaleDateString()} — {r.dominant.join(", ")} · shadow: {r.shadowLead}</p>)}
        </div>
      )}
    </div>
  );
}
