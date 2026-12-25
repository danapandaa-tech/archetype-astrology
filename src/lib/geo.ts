export type Place = { name: string; lat: number; lon: number; tz: string };

export async function searchPlaces(q: string): Promise<Place[]> {
  if (q.trim().length < 2) return [];
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`, { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error("Place search failed");
  const j = (await r.json()) as { results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number; timezone: string }[] };
  return (j.results ?? []).map((p) => ({
    name: [p.name, p.admin1, p.country].filter(Boolean).join(", "),
    lat: p.latitude, lon: p.longitude, tz: p.timezone,
  }));
}
