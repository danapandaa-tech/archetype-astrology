import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { liveAvailable, useAIMode } from "@/lib/ai-mode";
import { checkOwnerCode, saveOwnerCode } from "@/lib/owner-access";

function useLiveAvailable() {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let mounted = true;
    void liveAvailable().then((value) => { if (mounted) setAvailable(value); });
    return () => { mounted = false; };
  }, []);
  return available;
}

export function AIModeControl() {
  const { live, setLive, owner } = useAIMode();
  const [status, setStatus] = useState<{ signedIn: boolean; loginEnabled: boolean }>();
  useEffect(() => {
    void fetch("/api/astrologer", { cache: "no-store" }).then(r => r.json()).then(setStatus).catch(() => {});
  }, []);
  const available = useLiveAvailable();
  if (!available) return <span className="rounded border border-border px-2 py-0.5 text-xs text-muted-foreground">Demo</span>;
  if (!owner && !status?.signedIn) {
    return status?.loginEnabled
      ? <a className="text-sm underline" href={"/api/astrologer?login&from=" + (window.location.pathname === "/dreams" ? "dreams" : "astrologer")}>Sign in with Google for 3 live readings a day</a>
      : <span className="text-xs">Demo · Live sign-in unavailable</span>;
  }
  return <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Reading mode">
    <Button type="button" variant={live ? "ghost" : "secondary"} size="sm" onClick={() => setLive(false)} aria-pressed={!live}>Demo</Button>
    <Button type="button" variant={live ? "secondary" : "ghost"} size="sm" onClick={() => setLive(true)} aria-pressed={live}>Live</Button>
    {status?.signedIn && <form action="/api/astrologer?logout" method="post">
      <button className="px-2 text-xs underline" type="submit">Sign out</button>
    </form>}
  </div>;
}

export function AIDemoNote() {
  const { live, owner } = useAIMode();
  const available = useLiveAvailable();
  return <div className="mt-3 text-center text-xs text-muted-foreground">
    <p>{live
      ? `Live readings send your question and chart summary to our model. A birth place you type is looked up with Open-Meteo. ${owner ? "You have 30 a day with owner access." : "Chat and dreams share 3 daily readings per account and network, 50 overall. Resets at midnight UTC."}`
      : "Local readings · authored symbolic interpretations, no live AI charges."}</p>
    {available && <p>Sign-in covers live readings only. Saved charts, dreams and conversations stay in this browser after sign-out.</p>}
    {available && <OwnerAccess />}
  </div>;
}

/** Lets the owner unlock the larger daily allowance in this browser. */
function OwnerAccess() {
  const { owner, setOwner, setLive } = useAIMode();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "checking" | "wrong" | "failed">("idle");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = code.trim();
    if (!value || state === "checking") return;
    setState("checking");
    try {
      if (!(await checkOwnerCode(value))) { setState("wrong"); return; }
      saveOwnerCode(value);
      setOwner(true); setLive(true); setOpen(false); setCode(""); setState("idle");
    } catch { setState("failed"); }
  };
  if (owner) return <p className="mt-1">Owner access is on in this browser. <button type="button" className="min-h-6 underline" onClick={() => { saveOwnerCode(""); setOwner(false); }}>Turn off</button></p>;
  if (!open) return <button type="button" className="mt-1 min-h-6 underline" onClick={() => setOpen(true)}>Have an access code?</button>;
  return <form onSubmit={submit} className="mx-auto mt-2 flex max-w-sm flex-wrap justify-center gap-2">
    <Input type="password" autoComplete="off" autoFocus aria-label="Access code" placeholder="Access code" value={code} onChange={(e) => { setCode(e.target.value); setState("idle"); }} className="h-9 min-w-0 flex-1" />
    <Button type="submit" size="sm" className="h-9" disabled={!code.trim() || state === "checking"}>{state === "checking" ? "Checking…" : "Unlock"}</Button>
    <Button type="button" size="sm" variant="ghost" className="h-9" onClick={() => { setOpen(false); setCode(""); setState("idle"); }}>Cancel</Button>
    <p role="status" className="w-full empty:hidden">{state === "wrong" ? "That code did not match." : state === "failed" ? "Could not check the code just now. Please try again." : ""}</p>
  </form>;
}

/** Marks a reading that came from the model rather than the authored library. */
export function LiveReadingLabel() {
  return <p className="text-xs text-primary">by our astro-seer engine</p>;
}
