import { createContext, useContext, useState, type ReactNode } from "react";

export const LIVE_AVAILABLE = import.meta.env["VITE_AI_LIVE"] === "true";
const ModeContext = createContext({ live: false, setLive: (_live: boolean) => {} });

/** Live is always opt-in for this page session, even when the deployment flag allows it. */
export function AIModeProvider({ children }: { children: ReactNode }) {
  const [live, setLive] = useState(false);
  return <ModeContext.Provider value={{ live, setLive }}>{children}</ModeContext.Provider>;
}

export const useAIMode = () => useContext(ModeContext);