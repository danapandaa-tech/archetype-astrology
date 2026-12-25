import type { ComponentType, ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Route } from "@/routes/chart";
import { computeChart, fmtLon, type BirthData } from "@/lib/astro";

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => ({ options }), Link: ({ children }: { children: ReactNode }) => <a>{children}</a> }));
vi.mock("@/components/SiteHeader", () => ({ PageTitle: ({ title, children }: { title: string; children: ReactNode }) => <header><h1>{title}</h1>{children}</header> }));

const b: BirthData = { id: "rectify", name: "Rectification test", date: "1973-04-29", time: "06:00", place: "Timișoara", lat: 45.75, lon: 21.23, tz: "Europe/Bucharest", createdAt: 0 };
const Page = Route.options.component as ComponentType;
HTMLElement.prototype.scrollIntoView = vi.fn();
afterEach(() => { cleanup(); localStorage.clear(); });

it("runs epoch calculation, saves the chosen 06:11 time, redraws and reads it after remount", async () => {
  localStorage.setItem("aa.charts", JSON.stringify([b, { ...b, id: "other", name: "Other" }]));
  localStorage.setItem("aa.activeChart", JSON.stringify(b.id));
  const view = render(<Page />);
  const wheel = await screen.findByRole("img", { name: "Natal chart wheel" });
  const originalWheel = wheel.innerHTML;
  fireEvent.click(screen.getByRole("radio", { name: "Prenatal epoch" }));
  fireEvent.click(screen.getByRole("button", { name: "Run rectification" }));
  const apply = await screen.findByRole("button", { name: "Apply later Prenatal epoch · conception Moon" }, { timeout: 10000 });
  fireEvent.click(apply);
  expect(JSON.parse(localStorage.getItem("aa.charts") ?? "[]")).toMatchObject([{ time: "06:11" }, { time: "06:00" }]);
  expect(JSON.parse(localStorage.getItem("aa.rectified") ?? "[]")).toMatchObject([{ chart: { time: "06:11" }, origin: { time: "06:00" }, label: "Prenatal epoch · conception Moon · Later", epoch: { pole: "Ascendant" } }]);
  expect(wheel.innerHTML).not.toBe(originalWheel);
  const expected = computeChart({ ...b, time: "06:11" });
  expect(screen.getByText("ASC Ascendant").closest("tr")).toHaveTextContent(fmtLon(expected.asc));
  expect(screen.getAllByRole("table")).toHaveLength(2);
  view.unmount();
  render(<Page />);
  await screen.findByText(/Born 1973-04-29 at 06:11/);
  expect(screen.getByText("ASC Ascendant").closest("tr")).toHaveTextContent(fmtLon(expected.asc));
});

it("leaves out the angles and houses when the birth time is unknown, until a time is applied", async () => {
  localStorage.setItem("aa.charts", JSON.stringify([{ ...b, time: "12:00", timeUnknown: true }]));
  render(<Page />);
  await screen.findByText(/birth time unknown/);
  expect(screen.queryByText("ASC Ascendant")).toBeNull();
  expect(screen.queryByText("ASC")).toBeNull();
  expect(screen.queryByRole("columnheader", { name: "House" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Birth-time rectification" }));
  fireEvent.click(await screen.findByRole("radio", { name: "Prenatal epoch" }));
  fireEvent.click(screen.getByRole("button", { name: "Run rectification" }));
  const [apply] = await screen.findAllByRole("button", { name: /^Apply (earlier|later) / }, { timeout: 10000 });
  fireEvent.click(apply!);
  expect(JSON.parse(localStorage.getItem("aa.charts") ?? "[]")[0]).toMatchObject({ timeUnknown: false });
  expect(screen.getByText("ASC Ascendant")).toBeInTheDocument();
});

it("saves a syzygy candidate calculated from a changed birth date rather than the original date", async () => {
  localStorage.setItem("aa.charts", JSON.stringify([b]));
  render(<Page />);
  await screen.findByRole("img", { name: "Natal chart wheel" });
  fireEvent.click(screen.getByRole("radio", { name: "Trutine of Hermes · syzygy" }));
  fireEvent.change(screen.getByLabelText("Birth date"), { target: { value: "1973-04-30" } });
  fireEvent.click(screen.getByRole("button", { name: "Run rectification" }));
  const preview = await screen.findByRole("button", { name: "Preview earlier Trutine of Hermes · prenatal syzygy" }, { timeout: 10000 });
  fireEvent.click(preview);
  expect(JSON.parse(localStorage.getItem("aa.charts") ?? "[]")[0]?.date).toBe("1973-04-29");
  fireEvent.click(screen.getByRole("button", { name: "Apply earlier Trutine of Hermes · prenatal syzygy" }));
  const saved = JSON.parse(localStorage.getItem("aa.charts") ?? "[]")[0] as BirthData;
  expect(saved.date).toBe("1973-04-30");
  expect(saved.time).not.toBe("06:00");
  expect(screen.getByText("ASC Ascendant").closest("tr")).toHaveTextContent(fmtLon(computeChart(saved).asc));
});