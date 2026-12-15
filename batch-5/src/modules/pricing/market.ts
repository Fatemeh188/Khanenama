import { toJalali } from "../../lib/date/jalali";
import { median } from "./stats";
import type { PricedListing } from "./types";

export const MIN_BUCKET = 3;

export interface MonthPoint { label: string; value: number; count: number }
export interface NeighborhoodStat { name: string; count: number; medianPpm2: number | null; medianPrice: number | null }
export interface DistrictCompare { district: number; previous: number; current: number }
export interface MarketSummary {
  saleCount: number;
  cityMedianPpm2: number | null;
  neighborhoods: NeighborhoodStat[];
  series: MonthPoint[];
  /** مقایسه‌ی نیمه‌ی اخیر در برابر نیمه‌ی قبلی بازه؛ null = داده‌ی کافی نیست */
  growthPercent: number | null;
  districts: DistrictCompare[];
}

const ppm2 = (l: PricedListing) => l.value / l.area;
const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

/** کلید ماه جلالی برای مقایسه/مرتب‌سازی */
const monthKey = (d: Date) => { const j = toJalali(d); return j.year * 12 + (j.month - 1); };

/**
 * خلاصه‌ی بازار فقط از آگهی‌های فروشِ ثبت‌شده در سایت (قیمت درخواستی، نه قیمت معامله).
 * هر ماه/گروه با کمتر از ${MIN_BUCKET} آگهی نمایش داده نمی‌شود تا عدد گمراه‌کننده نسازد.
 * تذکر: فقط آگهی‌های «هم‌اکنون منتشرشده» شمرده می‌شوند (آگهی‌های حذف/منقضی‌شده در آمار گذشته نیستند).
 */
export function summarizeMarket(listings: readonly PricedListing[], now: Date, months: number): MarketSummary {
  const sales = listings.filter((l) => l.transaction === "SALE" && l.value > 0 && l.area > 0);
  const nowKey = monthKey(now);
  const startKey = nowKey - (months - 1);

  const byNb = new Map<string, PricedListing[]>();
  for (const l of sales) byNb.set(l.neighborhood, [...(byNb.get(l.neighborhood) ?? []), l]);
  const neighborhoods: NeighborhoodStat[] = [...byNb.entries()].map(([name, ls]) => ({
    name, count: ls.length,
    medianPpm2: ls.length >= MIN_BUCKET ? Math.round(median(ls.map(ppm2))) : null,
    medianPrice: ls.length >= MIN_BUCKET ? Math.round(median(ls.map((l) => l.value))) : null,
  })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "fa"));

  const dated = sales.filter((l): l is PricedListing & { publishedAt: Date } => l.publishedAt !== null && monthKey(l.publishedAt) >= startKey && monthKey(l.publishedAt) <= nowKey);
  const buckets = new Map<number, number[]>();
  for (const l of dated) { const k = monthKey(l.publishedAt); buckets.set(k, [...(buckets.get(k) ?? []), ppm2(l)]); }
  const series: MonthPoint[] = [...buckets.entries()].filter(([, v]) => v.length >= MIN_BUCKET).sort((a, b) => a[0] - b[0])
    .map(([k, v]) => ({ label: months > 12 ? `${MONTHS[k % 12]} ${Math.floor(k / 12)}` : (MONTHS[k % 12] as string), value: Math.round(median(v)), count: v.length }));

  // نیمه‌ی اخیر در برابر نیمه‌ی قبلی؛ برای رشد دست‌کم ۵ آگهی در هر نیمه
  const half = Math.floor(months / 2);
  const recent = dated.filter((l) => monthKey(l.publishedAt) > nowKey - half);
  const earlier = dated.filter((l) => monthKey(l.publishedAt) <= nowKey - half);
  const growthPercent = half >= 1 && recent.length >= 5 && earlier.length >= 5
    ? Math.round(((median(recent.map(ppm2)) / median(earlier.map(ppm2))) - 1) * 1000) / 10 : null;

  const districts: DistrictCompare[] = [];
  for (const d of [...new Set(dated.map((l) => l.district))].sort((a, b) => a - b)) {
    const r = recent.filter((l) => l.district === d);
    const e = earlier.filter((l) => l.district === d);
    if (r.length >= MIN_BUCKET && e.length >= MIN_BUCKET) districts.push({ district: d, previous: Math.round(median(e.map(ppm2))), current: Math.round(median(r.map(ppm2))) });
  }

  return { saleCount: sales.length, cityMedianPpm2: sales.length >= MIN_BUCKET ? Math.round(median(sales.map(ppm2))) : null, neighborhoods, series, growthPercent, districts };
}
