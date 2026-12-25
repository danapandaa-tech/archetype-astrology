import { toast } from "sonner";
import type { BirthData } from "./astro";
import { rectifiedSnapshot, type RectificationOrigin } from "./rectified";
import { uid, useCharts, useHouseSystem, useRectifiedTimes } from "./store";

export type Moment = { date: string; time: string };

/** The one way a candidate becomes the chart's birth time: records a snapshot, then updates the chart. */
export function useApplyTime() {
  const [, setCharts] = useCharts();
  const [system] = useHouseSystem();
  const [, setRectified] = useRectifiedTimes();
  return (b: BirthData, moment: Moment, label = "Rectified time", origin?: RectificationOrigin) => {
    try {
      const record = rectifiedSnapshot(
        { ...b, date: moment.date, time: moment.time, timeUnknown: false },
        label,
        origin ?? { date: b.date, time: b.time, windowMin: 120 },
        system,
        uid(),
      );
      setRectified((records) => [record, ...records]);
      setCharts((cs) =>
        cs.map((chart) =>
          chart.id === b.id ? { ...chart, date: moment.date, time: moment.time, timeUnknown: false } : chart,
        ),
      );
      toast.success(`Birth time saved: ${moment.date} at ${moment.time}.`);
      return true;
    } catch {
      toast.error("Your browser could not save this time. Please free some storage and try again.");
      return false;
    }
  };
}
