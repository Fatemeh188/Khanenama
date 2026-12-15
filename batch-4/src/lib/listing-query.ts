/**
 * منطق خالص جستجو، فیلتر، مرتب‌سازی و صفحه‌بندی آگهی‌ها.
 * فعلاً روی داده‌ی نمایشی اجرا می‌شود؛ در فاز ۴ همین قرارداد (ListingFilters) به کوئری دیتابیس نگاشت می‌شود.
 */
import { parseProximity, type NearestFn } from "../modules/poi";
import { toEnglishDigits } from "./format/digits";
import type { Amenity, DemoProperty, PropertyKind, TransactionType } from "@/data/demo/types";

export type SortKey = "newest" | "price-asc" | "price-desc" | "rating";
export const SORT_LABEL: Record<SortKey, string> = {
  newest: "جدیدترین",
  "price-asc": "ارزان‌ترین",
  "price-desc": "گران‌ترین",
  rating: "بیشترین امتیاز",
};
export const PAGE_SIZE = 6;
const MILLION = 1_000_000;

export interface ListingFilters {
  transactions: TransactionType[];
  neighborhood?: string;
  kind?: PropertyKind;
  q?: string;
  /** تومان */
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  /** 4 یعنی «۴ و بیشتر» */
  bedrooms?: number;
  amenities: Amenity[];
  /** حداکثر فاصله‌ی مستقیم تا نزدیک‌ترین مترو/مدرسه (متر؛ ۵۰۰/۱۰۰۰/۲۰۰۰) */
  nearMetro?: number;
  nearSchool?: number;
  sort: SortKey;
  page: number;
  view: "grid" | "list";
}

type RawParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** عدد از ورودی کاربر (ارقام فارسی هم پذیرفته می‌شود)؛ نامعتبر → undefined */
function num(v: string | undefined): number | undefined {
  if (!v) return undefined;
  const n = Number(toEnglishDigits(v).trim());
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** «80-120» یا «200-» → [min,max] */
function range(v: string | undefined): [number | undefined, number | undefined] {
  if (!v) return [undefined, undefined];
  const [a, b] = toEnglishDigits(v).split("-");
  return [num(a), num(b)];
}

const AMENITIES: Amenity[] = ["parking", "elevator", "storage", "balcony"];
const KINDS: PropertyKind[] = ["apartment", "villa", "land", "commercial"];

/** پارامترهای URL → فیلترهای تمیز و امن. `defaults.transactions` نوع معامله‌ی صفحه است. */
export function parseListingParams(raw: RawParams, defaults: { transactions: TransactionType[] }): ListingFilters {
  const [aMin, aMax] = range(first(raw.area));
  const [pMin, pMax] = range(first(raw.price)); // میلیون تومان
  const minArea = num(first(raw.minArea)) ?? aMin;
  const maxArea = num(first(raw.maxArea)) ?? aMax;
  const minPriceM = num(first(raw.minPrice)) ?? pMin;
  const maxPriceM = num(first(raw.maxPrice)) ?? pMax;
  const sortRaw = first(raw.sort) as SortKey | undefined;
  const amenityRaw = ([] as string[]).concat(raw.amenity ?? []);
  const bedrooms = num(first(raw.bedrooms));
  const page = Math.floor(num(first(raw.page)) ?? 1);

  let transactions = defaults.transactions;
  const type = first(raw.type);
  if (type === "full") transactions = ["FULL_DEPOSIT"];
  else if (type === "rent") transactions = ["RENT"];

  return {
    transactions,
    neighborhood: first(raw.neighborhood)?.trim() || undefined,
    kind: KINDS.find((k) => k === first(raw.kind)),
    q: first(raw.q)?.trim().slice(0, 80) || undefined,
    minPrice: minPriceM === undefined ? undefined : minPriceM * MILLION,
    maxPrice: maxPriceM === undefined ? undefined : maxPriceM * MILLION,
    minArea,
    maxArea,
    bedrooms: bedrooms && bedrooms >= 1 ? Math.min(Math.floor(bedrooms), 4) : undefined,
    amenities: AMENITIES.filter((a) => amenityRaw.includes(a)),
    nearMetro: parseProximity(first(raw.nearMetro)),
    nearSchool: parseProximity(first(raw.nearSchool)),
    sort: sortRaw && sortRaw in SORT_LABEL ? sortRaw : "newest",
    page: page >= 1 ? page : 1,
    view: first(raw.view) === "list" ? "list" : "grid",
  };
}

/** قیمت اصلی برای مرتب‌سازی و فیلتر: فروش=قیمت کل، اجاره=اجاره‌ی ماهانه، رهن کامل=مبلغ رهن */
export function primaryPrice(p: DemoProperty): number {
  if (p.transaction === "SALE") return p.price ?? 0;
  if (p.transaction === "RENT") return p.monthlyRent ?? 0;
  return p.deposit ?? 0;
}

export interface ListingResult { items: DemoProperty[]; total: number; page: number; pageCount: number }

/** آیا آگهی با فیلترها می‌خواند؟ (منطق واحد برای فهرست و اعلان جست‌وجوی ذخیره‌شده) */
export function matchesListing(p: DemoProperty, f: ListingFilters, nearest?: NearestFn): boolean {
  const q = f.q?.toLowerCase();
  if (!f.transactions.includes(p.transaction)) return false;
  if (f.neighborhood && p.neighborhood !== f.neighborhood) return false;
  if (f.kind && p.kind !== f.kind) return false;
  if (q && !`${p.title} ${p.neighborhood} ${p.city}`.toLowerCase().includes(q)) return false;
  const price = primaryPrice(p);
  if (f.minPrice !== undefined && price < f.minPrice) return false;
  if (f.maxPrice !== undefined && price > f.maxPrice) return false;
  if (f.minArea !== undefined && p.area < f.minArea) return false;
  if (f.maxArea !== undefined && p.area > f.maxArea) return false;
  if (f.bedrooms !== undefined && (f.bedrooms >= 4 ? p.bedrooms < 4 : p.bedrooms !== f.bedrooms)) return false;
  if (f.amenities.some((a) => !p.amenities.includes(a))) return false;
  // فیلتر نزدیکی فقط وقتی داده‌ی مکان‌ها هست اعمال می‌شود؛ آگهیِ بی‌مختصات یا دورتر از حد کنار گذاشته می‌شود.
  if (nearest) {
    for (const [type, max] of [["metro", f.nearMetro], ["school", f.nearSchool]] as const) {
      if (max === undefined) continue;
      const d = p.lat !== undefined && p.lng !== undefined ? nearest(type, p.lat, p.lng) : null;
      if (d === null || d > max) return false;
    }
  }
  return true;
}

export function queryListings(all: DemoProperty[], f: ListingFilters, pageSize = PAGE_SIZE, nearest?: NearestFn): ListingResult {
  const filtered = all.filter((p) => matchesListing(p, f, nearest));

  const sorted = [...filtered].sort((a, b) => {
    switch (f.sort) {
      case "price-asc": return primaryPrice(a) - primaryPrice(b);
      case "price-desc": return primaryPrice(b) - primaryPrice(a);
      case "rating": return b.rating - a.rating || b.reviewCount - a.reviewCount;
      default: return b.publishedOrder - a.publishedOrder;
    }
  });

  const total = sorted.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(f.page, pageCount);
  return { items: sorted.slice((page - 1) * pageSize, page * pageSize), total, page, pageCount };
}

/** ساخت query-string با حفظ پارامترهای دیگر؛ مقدار تهی/undefined حذف می‌شود. */
export function buildQuery(raw: RawParams, patch: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) {
    if (k in patch) continue;
    for (const item of ([] as string[]).concat(v ?? [])) if (item !== "") sp.append(k, item);
  }
  for (const [k, v] of Object.entries(patch)) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `?${s}` : "";
}
