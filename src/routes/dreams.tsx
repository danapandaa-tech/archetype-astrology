import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { PageTitle } from "@/components/SiteHeader";
import { MessageResponse } from "@/components/ai-elements/message";
import { tidyMarkdown } from "@/lib/tidy-markdown";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { retrieveDreamSymbols } from "@/lib/demo-responses";
import type { DreamLens } from "@/lib/symbolic-readings";
import { buildContext } from "@/lib/context";
import { streamAstrologer } from "@/lib/stream-chat";
import { uid, useActiveChart, useDreams, useHouseSystem, type Dream } from "@/lib/store";
import { AIModeControl, AIDemoNote, LiveReadingLabel } from "@/components/AIModeControl";
import { useAIMode } from "@/lib/ai-mode";

export const Route = createFileRoute("/dreams")({
  head: () => ({ meta: [{ title: "Dream Interpreter — Archetype Astrology" }, { name: "description", content: "Log dreams and decode archetypal symbols — Shadow, Anima/Animus, Self — woven with your current transits." }, { property: "og:title", content: "Dream Interpreter — Archetype Astrology" }, { property: "og:description", content: "Log dreams and decode archetypal symbols — Shadow, Anima/Animus, Self — woven with your current transits." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Dreams,
});

function Dreams() {
  const [dreams, setDreams] = useDreams();
  const { chart } = useActiveChart();
  const [system] = useHouseSystem();
  const { live: liveAI, setLive: setLiveAI } = useAIMode();
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const [lens, setLens] = useState<DreamLens>("compare");
  const live_symbols = retrieveDreamSymbols(text);

  const analyze = async (d: Dream) => {
    setBusy(d.id); setLive("");
    let acc = "";
    try {
      const recent = dreams.filter((x) => x.id !== d.id).slice(0, 5).map((x) => `${new Date(x.date).toDateString()}: ${x.title} — symbols ${x.symbols.join(", ")}`).join("\n");
      const result = await streamAstrologer({ mode: "dream", dreamLens: lens, context: buildContext(chart, `Reading lens: ${lens}. ${recent ? `Recent dream patterns:\n${recent}` : ""}`, system), messages: [{ role: "user", content: `Dream "${d.title}":\n${d.text}` }] }, (t) => { acc += t; setLive(acc); }, undefined, liveAI);
      if (result.capped) setLiveAI(false);
      setDreams((ds) => ds.map((x) => (x.id === d.id ? { ...x, analysis: acc, lens, source: result.source, notice: result.notice } : x)));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Analysis failed");
    } finally { setBusy(null); }
  };

  const save = () => {
    if (!text.trim()) { toast.error("Describe your dream first."); return; }
    const d: Dream = { id: uid(), date: Date.now(), title: title.trim() || "Untitled dream", text, symbols: retrieveDreamSymbols(text).map(([key]) => key) };
    setDreams((ds) => [d, ...ds]);
    setTitle(""); setText("");
    void analyze(d);
  };

  return (
    <div className="space-y-8">
      <PageTitle eyebrow="The Jungian mirror" title="Dream Interpreter">Dreams are letters from the unconscious. Record them, and let the archetypes speak.</PageTitle>
      <div className="glass space-y-3 rounded-2xl p-6">
        <div role="group" aria-label="Dream interpretation lens" className="flex flex-wrap gap-1">
          {([['compare', 'Compare'], ['traditional', 'Traditional'], ['modern', 'Modern']] as const).map(([value, label]) => <Button key={value} size="sm" variant={lens === value ? "secondary" : "ghost"} aria-pressed={lens === value} disabled={!!busy} onClick={() => setLens(value)}>{label}</Button>)}
        </div>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Dream title" />
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder="I was in an old house by the sea, and a dark figure was waiting in the basement…" />
        {live_symbols.length > 0 && <div className="flex flex-wrap gap-2">{live_symbols.map(([key]) => <span key={key} className="rounded-full bg-secondary px-3 py-1 text-xs">{key}</span>)}</div>}
        <div className="flex items-center justify-between gap-3"><Button onClick={save} disabled={!!busy}>Save & interpret</Button><AIModeControl /></div>
        <AIDemoNote />
      </div>
      <div className="space-y-4">
        {dreams.map((d) => (
          <article key={d.id} className="glass rounded-2xl p-6">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs text-muted-foreground">{new Date(d.date).toLocaleString()}</p><h2 className="font-display text-2xl">{d.title}</h2></div>
              <button aria-label="Delete dream" onClick={() => setDreams((ds) => ds.filter((x) => x.id !== d.id))} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{d.text}</p>
            {d.symbols.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{d.symbols.map((s) => <span key={s} className="rounded-full border border-amethyst/50 px-3 py-0.5 text-xs">{s}</span>)}</div>}
            <div className="mt-4 border-t border-border pt-4">
              {busy === d.id ? (live ? <MessageResponse>{tidyMarkdown(live)}</MessageResponse> : <Shimmer>Reading the symbols…</Shimmer>)
                : d.analysis ? <><p className="mb-3 text-xs text-primary">{d.lens === "traditional" ? "Traditional" : d.lens === "modern" ? "Modern" : d.lens === "compare" ? "Traditional & modern" : "Earlier reading"}</p>{d.source === "live" && <div className="mb-3"><LiveReadingLabel /></div>}{d.notice && <p role="status" className="mb-3 text-xs text-muted-foreground">{d.notice}</p>}<MessageResponse>{tidyMarkdown(d.analysis)}</MessageResponse><Button className="mt-4" variant="outline" size="sm" onClick={() => analyze(d)} disabled={!!busy}>Read again · {lens === "compare" ? "compare" : lens}</Button></>
                : <Button variant="outline" size="sm" onClick={() => analyze(d)} disabled={!!busy}>Interpret</Button>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
