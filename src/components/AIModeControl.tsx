import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { liveAvailable, useAIMode } from "@/lib/ai-mode";

export function AIModeControl() {
  const { live, setLive } = useAIMode();
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let mounted = true;
    void liveAvailable().then((value) => { if (mounted) setAvailable(value); });
    return () => { mounted = false; };
  }, []);
  if (!available) return <span className="rounded border border-border px-2 py-0.5 text-xs text-muted-foreground">Demo</span>;
  return <div className="flex gap-1" role="group" aria-label="Reading mode">
    <Button type="button" variant={live ? "ghost" : "secondary"} size="sm" onClick={() => setLive(false)} aria-pressed={!live}>Demo</Button>
    <Button type="button" variant={live ? "secondary" : "ghost"} size="sm" onClick={() => setLive(true)} aria-pressed={live}>Live</Button>
  </div>;
}

export function AIDemoNote() {
  const { live } = useAIMode();
  return <p className="mt-3 text-center text-xs text-muted-foreground">
    {live
      ? "Live readings send your question and chart summary to our model. This demo shares 3 a day per visitor and 50 a day overall."
      : "Local readings · authored symbolic interpretations, no live AI charges."}
  </p>;
}

/** Marks a reading that came from the model rather than the authored library. */
export function LiveReadingLabel() {
  return <p className="text-xs text-primary">by our fine-tuned astro-seer model</p>;
}
