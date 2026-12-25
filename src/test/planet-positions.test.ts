import { expect, it } from "vitest";
import { angularDistance, planetPositions } from "@/lib/astro";

// Apparent geocentric longitudes, ecliptic of date, from NASA JPL Horizons.
it.each([
  ["1977-12-18T07:00:00Z", { Sun: 266.2509, Moon: 6.2817, Mars: 131.3576, Jupiter: 91.7144, Saturn: 150.5054, Uranus: 224.6709, Neptune: 256.2428, Pluto: 196.398 }],
  ["2000-01-01T12:00:00Z", { Sun: 280.3689, Moon: 223.3238, Mars: 327.9633, Jupiter: 25.2531, Saturn: 40.3956, Uranus: 314.8092, Neptune: 303.193, Pluto: 251.4548 }],
  ["2026-12-25T06:00:00Z", { Sun: 273.4433, Moon: 110.4075, Mars: 158.8565, Jupiter: 146.7814, Saturn: 8.1169, Uranus: 62.5209, Neptune: 1.657, Pluto: 304.1569 }],
])("matches NASA on %s", (date, expected) => {
  const positions = planetPositions(new Date(date));
  for (const [key, lon] of Object.entries(expected)) expect(angularDistance(positions.find((p) => p.key === key)!.lon, lon), key).toBeLessThan(0.01);
});
