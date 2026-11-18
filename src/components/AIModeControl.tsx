import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LIVE_AVAILABLE, useAIMode } from "@/lib/ai-mode";

export function AIModeControl() {
  const { live, setLive } = useAIMode();
  return <div className="flex items-center gap-2 text-xs text-muted-foreground">
    <span className="rounded border border-border px-2 py-0.5">{live ? "Live" : "Demo"}</span>
    {LIVE_AVAILABLE && <details className="relative">
      <summary className="cursor-pointer list-none p-1" aria-label="AI settings" title="AI settings"><Settings2 className="h-3.5 w-3.5" /></summary>
      <div className="absolute right-0 bottom-full z-20 mb-2 w-56 rounded-md border border-border bg-popover p-3 shadow">
        <div className="flex gap-1" role="group" aria-label="AI mode">
          <Button variant={live ? "ghost" : "secondary"} size="sm" onClick={() => setLive(false)} aria-pressed={!live}>Demo</Button>
          <Button variant={live ? "secondary" : "ghost"} size="sm" onClick={() => setLive(true)} aria-pressed={live}>Live</Button>
        </div>
        <p className="mt-2">Live responses use workspace AI credits.</p>
      </div>
    </details>}
  </div>;
}

export function AIDemoNote() {
  const { live } = useAIMode();
  return live ? null : <p className="mt-3 text-center text-xs text-muted-foreground">Demo mode — symbolic reflections written in advance, not live AI. A mirror, not a prediction.</p>;
}