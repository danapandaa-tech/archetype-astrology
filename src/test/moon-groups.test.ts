import { describe, expect, it } from "vitest";
import { phaseGroup } from "@/lib/moon-groups";
describe("journal moon grouping", () => {
  it("maps the eight phases into four groups", () => {
    expect(phaseGroup("🌑 New Moon")).toBe("new");
    expect(phaseGroup("🌒 Waxing Crescent")).toBe("waxing");
    expect(phaseGroup("🌓 First Quarter")).toBe("waxing");
    expect(phaseGroup("🌕 Full Moon")).toBe("full");
    expect(phaseGroup("🌗 Last Quarter")).toBe("waning");
    expect(phaseGroup("🌘 Waning Crescent")).toBe("waning");
  });
});
