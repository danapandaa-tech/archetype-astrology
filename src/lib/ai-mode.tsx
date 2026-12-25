import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { checkOwnerCode, savedOwnerCode } from "./owner-access";

const ModeContext = createContext({ live: false, setLive: (_live: boolean) => {}, owner: false, setOwner: (_owner: boolean) => {} });

/** Live is opt-in for this page session, because it sends the chart summary to the model. */
export function AIModeProvider({ children }: { children: ReactNode }) {
  const [live, setLive] = useState(false);
  const [owner, setOwner] = useState(false);
  useEffect(() => {
    const code = savedOwnerCode();
    if (code) void checkOwnerCode(code).then(setOwner).catch(() => {});
  }, []);
  return <ModeContext.Provider value={{ live, setLive, owner, setOwner }}>{children}</ModeContext.Provider>;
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
