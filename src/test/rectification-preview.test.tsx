import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TrutineCard } from "@/components/TrutineCard";
import type { BirthData } from "@/lib/astro";

const b: BirthData = { id: "test", name: "Test", date: "1973-04-29", time: "06:00", place: "Timișoara", lat: 45.75, lon: 21.23, tz: "Europe/Bucharest", createdAt: 0 };
afterEach(cleanup);

it("previews a candidate without overwriting the saved 06:00 birth time", async () => {
  localStorage.setItem("aa.charts", JSON.stringify([b]));
  const onPreview = vi.fn();
  render(<TrutineCard b={b} initialOpen onApply={() => {}} onPreview={onPreview} onReset={() => {}} />);
  const button = await screen.findByRole("button", { name: "Preview later Prenatal epoch · conception Moon" }, { timeout: 10000 });
  fireEvent.click(button);
  expect(onPreview).toHaveBeenCalledTimes(1);
  const selected = onPreview.mock.calls[0]?.[0] as { time: string } | undefined;
  expect(selected?.time).toBe("06:11");
  expect(JSON.parse(localStorage.getItem("aa.charts") ?? "[]")[0]?.time).toBe("06:00");
  expect(b.time).toBe("06:00");
});

it("restores recorded time without closing either method's comparisons", async () => {
  const onReset = vi.fn();
  render(<TrutineCard b={b} initialOpen onApply={() => {}} onPreview={() => {}} onReset={onReset} />);
  await waitFor(() => expect(screen.getByRole("button", { name: "Back to recorded" })).toBeEnabled(), { timeout: 10000 });
  onReset.mockClear();
  fireEvent.click(screen.getByRole("button", { name: "Back to recorded" }));
  expect(onReset).toHaveBeenCalledTimes(1);
  expect(screen.getAllByRole("table")).toHaveLength(2);
});