import { useCallback, useEffect, useMemo, useState } from "react";
import type { BirthData, HouseSystem } from "./astro";
import { canonicalResult, type QuizResult } from "./archetypes";
import type { RectifiedTime } from "./rectified";
import type { DemoAllowance } from "./demo-allowance";

const EVT = "aa-store";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Browser-persisted state, hydration-safe and synced across components. */
export function useLocal<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(fallback);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setValue(read(key, fallback));
    setReady(true);
    const sync = (e: Event) => {
      const k = (e as CustomEvent<string>).detail ?? (e as StorageEvent).key;
      if (k === key) setValue(read(key, fallback));
    };
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = read(key, fallback);
      const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      window.localStorage.setItem(key, JSON.stringify(v));
      setValue(v);
      window.dispatchEvent(new CustomEvent(EVT, { detail: key }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return [value, set, ready] as const;
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export type Profile = { name: string; avatar?: string };
export type JournalEntry = { id: string; date: number; prompt: string; text: string; mood: string; phase: string };
export type Dream = { id: string; date: number; title: string; text: string; symbols: string[]; analysis?: string; lens?: "compare" | "traditional" | "modern"; source?: "live" | "demo"; notice?: string };
export type ChatMsg = { id: string; role: "user" | "assistant"; parts: { type: "text"; text: string }[]; source?: "live" | "demo"; notice?: string };
export type Thread = { id: string; title: string; updatedAt: number; messages: ChatMsg[] };

export const useProfile = () => useLocal<Profile>("aa.profile", { name: "" });
export const useCharts = () => useLocal<BirthData[]>("aa.charts", []);
export const useActiveChartId = () => useLocal<string | null>("aa.activeChart", null);
export const useJournal = () => useLocal<JournalEntry[]>("aa.journal", []);
export const useDreams = () => useLocal<Dream[]>("aa.dreams", []);
export function useQuizResults() {
  const [saved, setSaved, ready] = useLocal<QuizResult[]>("aa.quiz", []);
  const results = useMemo(() => saved.map(canonicalResult), [saved]);
  return [results, setSaved, ready] as const;
}
export const useThreads = () => useLocal<Thread[]>("aa.threads", []);
export const useRectifiedTimes = () => useLocal<RectifiedTime[]>("aa.rectified", []);
export const useDemoAllowance = () => useLocal<DemoAllowance>("aa.demoAllowance", { day: "", used: 0 });

export function useActiveChart() {
  const [charts, , ready] = useCharts();
  const [activeId] = useActiveChartId();
  const chart = charts.find((c) => c.id === activeId) ?? charts[0] ?? null;
  return { chart, ready };
}

export const useHouseSystem = () => useLocal<HouseSystem>("aa.houseSystem", "placidus");
