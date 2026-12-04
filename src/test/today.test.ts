import { describe, expect, it } from "vitest";
import { resonantTransit } from "@/lib/today";

const hit = (key: string, natal: string, orb: number) => ({ transit: { key } as never, natal, type: "Square", orb }) as never;

describe("resonantTransit", () => {
  it("only considers Chiron and the Big Three", () => {
    expect(resonantTransit([hit("Mars", "Venus", 0.1)])).toBeNull();
  });
  it("favours outer-planet contacts over a slightly tighter personal one", () => {
    const r = resonantTransit([hit("Mars", "Sun", 0.5), hit("Pluto", "Moon", 1.2)]) as any;
    expect(r.transit.key).toBe("Pluto");
  });
});
