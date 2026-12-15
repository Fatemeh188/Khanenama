import type { DemoProperty } from "../data/demo/types";
import { NEIGHBORHOOD_CENTERS } from "../data/neighborhood-centers";
import { formatTomanShort } from "./format/number";

export interface MapPoint { id: string; title: string; lat: number; lng: number; label: string; neighborhood: string; approximate: boolean }

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** جابه‌جایی کوچک و ثابت بر اساس شناسه (حدود ۳۰۰ متر) تا پین‌های هم‌محله روی هم نیفتند. */
function jitter(id: string): [number, number] {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return [(((h % 1000) / 1000) - 0.5) * 0.006, ((((h >>> 10) % 1000) / 1000) - 0.5) * 0.006];
}

function priceLabel(p: DemoProperty): string {
  if (p.transaction === "SALE") return p.price != null ? formatTomanShort(p.price) : "";
  return p.monthlyRent != null ? `${formatTomanShort(p.monthlyRent)} / ماه` : p.deposit != null ? `ودیعه ${formatTomanShort(p.deposit)}` : "";
}

/**
 * آگهی‌ها را به نقطه‌ی نقشه تبدیل می‌کند. آگهی بدون مختصات: اگر محله‌اش شناخته‌شده باشد مرکز تقریبی محله (approximate=true)،
 * وگرنه رد می‌شود. مختصات نامعتبر یا خارج از بازه رد می‌شود.
 */
export function toMapPoints(items: readonly DemoProperty[]): MapPoint[] {
  const out: MapPoint[] = [];
  for (const p of items) {
    let lat: number | null = null, lng: number | null = null, approximate = false;
    if (isNum(p.lat) && isNum(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180) { lat = p.lat; lng = p.lng; }
    else {
      const c = NEIGHBORHOOD_CENTERS[p.neighborhood];
      if (c) { const [dy, dx] = jitter(p.id); lat = c[0] + dy; lng = c[1] + dx; approximate = true; }
    }
    if (lat === null || lng === null) continue;
    out.push({ id: p.id, title: p.title, lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5, label: priceLabel(p), neighborhood: p.neighborhood, approximate });
  }
  return out;
}
