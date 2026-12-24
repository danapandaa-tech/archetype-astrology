import type { ComponentType, ReactNode } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { fitLabel, fmtError } from "@/lib/trutine";
import { Route } from "@/routes/rectified";
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => ({ options }), Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a> }));
afterEach(() => { cleanup(); localStorage.clear(); });

it("labels fits at the documented boundaries and shows both units", () => {
  expect([0, 0.2499, 0.25, 0.9999, 1, 2.4999, 2.5, 40].map(fitLabel)).toEqual(["Exact", "Exact", "Close", "Close", "Moderate", "Moderate", "Weak", "Weak"]);
  expect(fmtError(0.13)).toBe("0.13° · 7.8′");
  expect(fmtError(45.1)).toBe("45.10° · 2706′");
});

it("opens with a labelled read-only example when no chart is saved", async () => {
  const Page = Route.options.component as ComponentType;
  render(<Page />);
  const summary = await screen.findByLabelText("Syzygy summary", {}, { timeout: 10000 });
  expect(within(summary).getByText(/^(New|Full) Moon$/)).toBeInTheDocument();
  expect(screen.getByText("Example")).toBeInTheDocument();
  expect(screen.getAllByRole("table")).toHaveLength(2);
  expect(screen.getAllByText(/^\d+\.\d{2}° · \d+(\.\d)?′$/).length).toBe(6);
  for (const label of ["Exact", "Close", "Moderate", "Weak"]) expect(screen.getAllByText(label).length).toBeGreaterThan(0);
  expect(screen.queryByRole("button", { name: /^(Apply|Preview)/ })).toBeNull();
  expect(screen.getByRole("link", { name: "Use my birth details" })).toHaveAttribute("href", "/chart");
  expect(screen.getByText(/cannot confirm a birth time/)).toBeInTheDocument();
  expect(localStorage.getItem("aa.charts")).toBeNull();
});
