import { distanceMeters } from "../property/geo";

export type PoiType = "metro" | "school";
export interface Poi { type: PoiType; name: string; lat: number; lng: number }
export const PROXIMITY_STEPS = [500, 1000, 2000] as const;
export type ProximityStep = (typeof PROXIMITY_STEPS)[number];
/** فاصله‌ی (متر) نزدیک‌ترین مکانِ آن نوع؛ اگر داده یا مختصات نبود null */
export type NearestFn = (type: PoiType, lat: number, lng: number) => number | null;

const valid = (p: unknown): p is Poi => {
  if (!p || typeof p !== "object") return false;
  const o = p as Record<string, unknown>;
  return (o.type === "metro" || o.type === "school") && typeof o.name === "string" && o.name.length > 0 && o.name.length <= 80
    && typeof o.lat === "number" && typeof o.lng === "number" && Number.isFinite(o.lat) && Number.isFinite(o.lng)
    && o.lat >= -90 && o.lat <= 90 && o.lng >= -180 && o.lng <= 180;
};

export class PoiIndex {
  readonly pois: Poi[];
  constructor(raw: readonly unknown[]) { this.pois = raw.filter(valid); }
  has(type: PoiType): boolean { return this.pois.some((p) => p.type === type); }
  get available(): boolean { return this.pois.length > 0; }
  nearest: NearestFn = (type, lat, lng) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    let best: number | null = null;
    for (const p of this.pois) {
      if (p.type !== type) continue;
      const d = distanceMeters({ lat, lng }, { lat: p.lat, lng: p.lng });
      if (best === null || d < best) best = d;
    }
    return best === null ? null : Math.round(best);
  };
}

/** فاصله‌ی مجاز از پارامتر URL (فقط ۵۰۰/۱۰۰۰/۲۰۰۰) */
export function parseProximity(v: string | undefined): ProximityStep | undefined {
  const n = Number(v);
  return (PROXIMITY_STEPS as readonly number[]).includes(n) ? (n as ProximityStep) : undefined;
}
