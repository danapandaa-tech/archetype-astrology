import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AIModeProvider } from "@/lib/ai-mode";
import { AIModeControl } from "@/components/AIModeControl";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("keeps live opt-in and returns to guest mode after logout in another tab", async () => {
  const status = (signedIn: boolean) => Response.json({ signedIn, live: true, loginEnabled: true, owner: false });
  const fetcher = vi.fn().mockResolvedValueOnce(status(true)).mockResolvedValueOnce(status(false));
  vi.stubGlobal("fetch", fetcher);
  render(<AIModeProvider><AIModeControl /></AIModeProvider>);
  const live = await screen.findByRole("button", { name: "Live" });
  expect(live).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(live);
  expect(live).toHaveAttribute("aria-pressed", "true");
  fireEvent.focus(window);
  expect(await screen.findByRole("link", { name: /Sign in with Google/ })).toBeVisible();
  expect(screen.queryByText("Live")).toBeNull();
});
