import type { ComponentType } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { rectifiedSnapshot } from "@/lib/rectified";
import { Route } from "@/routes/rectified";
import type { BirthData } from "@/lib/astro";
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => ({ options }), Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
const chart: BirthData = { id: "chart", name: "Dana", date: "1973-04-29", time: "06:11", place: "Timișoara", lat: 45.75, lon: 21.23, tz: "Europe/Bucharest", createdAt: 0 };
afterEach(() => { cleanup(); localStorage.clear(); });
it("retains both calculation breakdowns through JSON storage", () => {
  const record = rectifiedSnapshot(chart, "Epoch · Later", { date: chart.date, time: "06:00", windowMin: 120 }, "placidus", "one");
  const saved = JSON.parse(JSON.stringify(record));
  expect(saved.chart.time).toBe("06:11");
  expect(saved.origin.time).toBe("06:00");
  expect(saved.epoch.error).toBeLessThan(1);
  expect(saved.syzygy.kind).toBe("Full Moon");
  expect(new Date(saved.epoch.instant).getFullYear()).toBe(1972);
});
it("deletes only the chosen history record without modifying the natal chart", async () => {
  const record = rectifiedSnapshot(chart, "Epoch · Later", { date: chart.date, time: "06:00", windowMin: 120 }, "placidus", "one");
  localStorage.setItem("aa.rectified", JSON.stringify([record, { ...record, id: "two", chart: { ...chart, time: "05:05" } }]));
  localStorage.setItem("aa.charts", JSON.stringify([chart]));
  const Page = Route.options.component as ComponentType;
  render(<Page />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete rectified time 06:11" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete entry" }));
  expect(JSON.parse(localStorage.getItem("aa.rectified") ?? "[]").map((r: { id: string }) => r.id)).toEqual(["two"]);
  expect(JSON.parse(localStorage.getItem("aa.charts") ?? "[]")[0]?.time).toBe("06:11");
});
