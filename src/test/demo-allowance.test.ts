import { expect, it } from "vitest";
import { consumeDemo, localDay, remainingDemo } from "@/lib/demo-allowance";
it("allows five demo replies and blocks the sixth across persisted state", () => {
  const now = new Date(2026, 11, 22, 12);
  let allowance = { day: localDay(now), used: 0 };
  for (let i = 0; i < 5; i++) { expect(remainingDemo(allowance, now)).toBe(5 - i); allowance = consumeDemo(JSON.parse(JSON.stringify(allowance)), now); }
  expect(remainingDemo(allowance, now)).toBe(0);
  expect(consumeDemo(allowance, now).used).toBe(5);
});
it("restores five demo replies on the next local calendar day", () => {
  const today = new Date(2026, 11, 22, 23, 59);
  const allowance = { day: localDay(today), used: 5 };
  const tomorrow = new Date(2026, 11, 23, 0, 0);
  expect(remainingDemo(allowance, tomorrow)).toBe(5);
  expect(consumeDemo(allowance, tomorrow)).toEqual({ day: localDay(tomorrow), used: 1 });
});
