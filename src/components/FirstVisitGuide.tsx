import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocal } from "@/lib/store";

const STEPS = [
  { t: "Begin with your birth moment", d: "Enter your date, time and place of birth. Everything stays private, in this browser.", to: "/chart", cta: "Enter birth data" },
  { t: "Meet your Big Three", d: "Your Sun, Moon and Rising appear on the home page — three archetypal doorways into the Self.", to: "/", cta: "See them on home" },
  { t: "Visit the Chiron Sanctuary", d: "When you feel ready, explore the sacred wound and the medicine it slowly becomes.", to: "/chiron", cta: "Open the Sanctuary" },
] as const;

/** Gentle, dismissible three-step welcome, shown once. Never blocks the page. */
export function FirstVisitGuide() {
  const [seen, setSeen, ready] = useLocal<boolean>("aa.guideSeen", false);
  const [i, setI] = useState(0);
  if (!ready || seen) return null;
  const s = STEPS[i];
  const done = () => setSeen(true);
  return (
    <aside role="dialog" aria-label="Welcome guide" className="glass fixed inset-x-4 bottom-4 z-50 rounded-2xl p-5 sm:left-auto sm:right-6 sm:bottom-6 sm:w-96">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.25em] text-primary">Welcome · {i + 1} of {STEPS.length}</p>
        <button onClick={done} aria-label="Close guide" className="-m-3 p-3 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
      </div>
      <p className="mt-2 font-display text-2xl">{s.t}</p>
      <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button asChild size="sm" className="h-11 rounded-full px-4"><Link to={s.to} onClick={() => (i < STEPS.length - 1 ? setI(i + 1) : done())}>{s.cta}</Link></Button>
        {i < STEPS.length - 1
          ? <Button variant="ghost" size="sm" className="h-11" onClick={() => setI(i + 1)}>Next</Button>
          : <Button variant="ghost" size="sm" className="h-11" onClick={done}>Finish</Button>}
        <button onClick={done} className="ml-auto h-11 px-2 text-xs text-muted-foreground hover:text-foreground">Skip</button>
      </div>
    </aside>
  );
}
