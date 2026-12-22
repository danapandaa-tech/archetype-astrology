export const DAILY_DEMO_LIMIT = 5;
export type DemoAllowance = { day: string; used: number };
export function readDemoAllowance(raw: string | null): DemoAllowance {
  try {
    const value = JSON.parse(raw ?? "null");
    if (value && typeof value.day === "string" && Number.isInteger(value.used) && value.used >= 0) return { day: value.day, used: value.used };
  } catch { /* Damaged browser data starts a fresh allowance. */ }
  return { day: "", used: 0 };
}
export function localDay(now = new Date()) {
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}
export function remainingDemo(allowance: DemoAllowance, now = new Date()) {
  return Math.max(0, DAILY_DEMO_LIMIT - (allowance.day === localDay(now) ? allowance.used : 0));
}
export function consumeDemo(allowance: DemoAllowance, now = new Date()): DemoAllowance {
  return { day: localDay(now), used: Math.min(DAILY_DEMO_LIMIT, (allowance.day === localDay(now) ? allowance.used : 0) + 1) };
}
