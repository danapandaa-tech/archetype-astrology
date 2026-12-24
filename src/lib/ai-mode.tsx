import { createContext, useContext, useState, type ReactNode } from "react";

const ModeContext = createContext({ live: false, setLive: (_live: boolean) => {} });

/** Live is opt-in for this page session, because it sends the chart summary to the model. */
export function AIModeProvider({ children }: { children: ReactNode }) {
  const [live, setLive] = useState(false);
  return <ModeContext.Provider value={{ live, setLive }}>{children}</ModeContext.Provider>;
}

export const useAIMode = () => useContext(ModeContext);

let availability: Promise<boolean> | undefined;

/** Asks the server once per page load whether live readings are switched on. */
export function liveAvailable() {
  availability ??= fetch("/api/astrologer")
    .then(async (res) => res.ok && ((await res.json()) as { live?: unknown }).live === true)
    .catch(() => false);
  return availability;
}
