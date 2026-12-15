import type { Poi } from "./index";

interface El { type?: string; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }

/**
 * خروجی JSON ابزار Overpass (OpenStreetMap) → فهرست Poi.
 * مترو: railway=station + station=subway (یا subway=yes)؛ مدرسه: amenity=school. مورد بی‌نام یا بی‌مختصات رد می‌شود؛ تکراریِ هم‌نام و هم‌جا یکی می‌شود.
 */
export function overpassToPois(json: unknown): Poi[] {
  const els = (json as { elements?: El[] } | null)?.elements;
  if (!Array.isArray(els)) throw new Error("فایل Overpass نامعتبر است (کلید elements نیست).");
  const out: Poi[] = [];
  const seen = new Set<string>();
  for (const e of els) {
    const t = e.tags ?? {};
    const type = t.amenity === "school" ? "school" : t.railway === "station" && (t.station === "subway" || t.subway === "yes") ? "metro" : null;
    const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
    const name = (t["name:fa"] ?? t.name ?? "").trim().slice(0, 80);
    if (!type || !name || typeof lat !== "number" || typeof lng !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const key = `${type}|${name}|${lat.toFixed(4)}|${lng.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ type, name, lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 });
  }
  return out;
}
