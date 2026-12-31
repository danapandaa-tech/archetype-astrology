import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ownerHeaders } from "./owner-access";

type Status = { signedIn: boolean; loginEnabled: boolean; live: boolean; owner: boolean };
const ModeContext = createContext({
  live: false, setLive: (_live: boolean) => {}, owner: false, setOwner: (_owner: boolean) => {},
  status: undefined as Status | undefined,
});

/** Signing in never opts a person into transmitting a question or chart. */
export function AIModeProvider({ children }: { children: ReactNode }) {
  const [live, setLive] = useState(false);
  const [owner, setOwner] = useState(false);
  const [status, setStatus] = useState<Status>();
  useEffect(() => {
    let pending: AbortController | undefined;
    async function refresh() {
      pending?.abort();
      const controller = new AbortController();
      pending = controller;
      try {
        const res = await fetch("/api/astrologer", {
          cache: "no-store", headers: ownerHeaders(), signal: controller.signal,
        });
        if (!res.ok) throw new Error("Status unavailable");
        const next: Status = await res.json();
        if (controller.signal.aborted) return;
        setStatus(next);
        setOwner(next.owner);
        if (!next.live || !(next.owner || next.signedIn)) setLive(false);
      } catch {
        if (controller.signal.aborted) return;
        setLive(false);
        setOwner(false);
        setStatus(undefined);
      }
    }
    void refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      pending?.abort();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  return <ModeContext.Provider value={{ live, setLive, owner, setOwner, status }}>{children}</ModeContext.Provider>;
}

export const useAIMode = () => useContext(ModeContext);
