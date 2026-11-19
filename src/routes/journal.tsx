import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { PageTitle } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { lunarPhase } from "@/lib/astro";
import { uid, useJournal } from "@/lib/store";
import { MOON_GROUPS as GROUPS, phaseGroup } from "@/lib/moon-groups";

export const Route = createFileRoute("/journal")({
  head: () => ({ meta: [{ title: "Quantum Journal — Archetype Astrology" }, { name: "description", content: "Daily reflections woven with the lunar cycle, saved privately in your browser." }, { property: "og:title", content: "Quantum Journal — Archetype Astrology" }, { property: "og:description", content: "Daily reflections woven with the lunar cycle, saved privately in your browser." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Journal,
});

const PROMPTS = [
  "Which version of yourself did you choose to observe into being today?",
  "What unconscious pattern did you catch in the act today?",
  "Where did your Chiron wound speak — and what medicine did it offer?",
  "What synchronicity appeared, and what might it be pointing toward?",
  "What are you ready to release back into the field of potential?",
  "If your Shadow wrote you a letter tonight, what would it say?",
  "Which outer planet — awakening, dissolving, or transforming — moved through you today?",
];
const MOODS = ["✨ Luminous", "🌊 Tender", "🔥 Charged", "🌫 Foggy", "🌑 Descending", "🌱 Renewing"];

function Journal() {
  const [entries, setEntries] = useJournal();
  const [prompt, setPrompt] = useState(PROMPTS[0]);
  const [phase, setPhase] = useState("");
  const [text, setText] = useState("");
  const [mood, setMood] = useState(MOODS[0]);
  useEffect(() => {
    const d = new Date();
    setPrompt(PROMPTS[(d.getDate() + d.getMonth()) % PROMPTS.length]);
    const m = lunarPhase(d); setPhase(`${m.phase.emoji} ${m.phase.name}`);
  }, []);
  const save = () => {
    if (!text.trim()) { toast.error("Write a reflection first."); return; }
    setEntries((es) => [{ id: uid(), date: Date.now(), prompt, text, mood, phase }, ...es]);
    setText(""); toast.success("Reflection saved to your journal.");
  };
  return (
    <div className="space-y-8">
      <PageTitle eyebrow={`Today · ${phase}`} title="Daily Quantum Journal">Your attention is the observer. Write to witness the pattern as it collapses into awareness.</PageTitle>
      <div className="glass space-y-4 rounded-2xl p-6">
        <div className="flex items-start justify-between gap-3">
          <p className="font-display text-2xl italic">{prompt}</p>
          <Button variant="ghost" size="sm" onClick={() => setPrompt(PROMPTS[(PROMPTS.indexOf(prompt) + 1) % PROMPTS.length])}>New prompt</Button>
        </div>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} placeholder="Begin where you are…" />
        <div className="flex flex-wrap gap-2">{MOODS.map((m) => <button key={m} onClick={() => setMood(m)} className={`rounded-full border px-3 py-1 text-sm ${mood === m ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>{m}</button>)}</div>
        <Button onClick={save}>Save reflection</Button>
      </div>
      <div className="space-y-4">
        {entries.length === 0 && <p className="text-muted-foreground">Your journal history will appear here.</p>}
        {GROUPS.map((g) => {
          const list = entries.filter((e) => phaseGroup(e.phase) === g.id);
          if (!list.length) return null;
          return (
            <section key={g.id} className="space-y-3">
              <div className="flex items-baseline gap-3 pt-2"><h2 className="font-display text-2xl">{g.label}</h2><span className="text-xs text-muted-foreground">{list.length} · {g.note}</span></div>
              {list.map((e) => (
          <article key={e.id} className="glass rounded-2xl p-6">
            <div className="flex justify-between gap-3 text-xs text-muted-foreground"><span>{new Date(e.date).toLocaleString()} · {e.phase} · {e.mood}</span>
              <button aria-label="Delete entry" onClick={() => setEntries((es) => es.filter((x) => x.id !== e.id))}><Trash2 className="h-4 w-4" /></button></div>
            <p className="mt-2 font-display text-lg italic text-primary">{e.prompt}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{e.text}</p>
          </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
