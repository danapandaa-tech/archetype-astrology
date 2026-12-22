import type { BirthData, HouseSystem } from "./astro";
import { syzygyCandidates, trutineCandidates } from "./trutine";

export type RectificationOrigin = { date: string; time: string; windowMin: number };
type Factors = { asc: number; mc: number; pole: string; error: number };
export type RectifiedTime = {
  id: string; savedAt: number; chart: BirthData; origin: RectificationOrigin;
  label: string; houseSystem: HouseSystem;
  syzygy: (Factors & { kind: string; instant: string; lon: number }) | null;
  epoch: (Factors & { instant: string; moon: number }) | null;
};

export function rectifiedSnapshot(chart: BirthData, label: string, origin: RectificationOrigin, houseSystem: HouseSystem, id: string): RectifiedTime {
  const syz = syzygyCandidates(chart, 0).recorded;
  const epoch = trutineCandidates(chart, 0).recorded;
  return {
    id, savedAt: Date.now(), chart: { ...chart }, origin: { ...origin }, label, houseSystem,
    syzygy: syz ? { asc: syz.asc, mc: syz.mc, pole: syz.pole, error: syz.error, kind: syz.syzygy.kind, instant: syz.syzygy.date.toISOString(), lon: syz.syzygy.lon } : null,
    epoch: epoch ? { asc: epoch.asc, mc: epoch.mc, pole: epoch.pole, error: epoch.error, instant: epoch.conception.toISOString(), moon: epoch.conceptionMoon } : null,
  };
}

export const deleteRectified = (records: RectifiedTime[], id: string) => records.filter((record) => record.id !== id);
