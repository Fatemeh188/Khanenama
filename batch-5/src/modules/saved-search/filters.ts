import { parseListingParams, type ListingFilters } from "../../lib/listing-query";
import { formatNumber, formatTomanShort } from "../../lib/format/number";
import { KIND_LABEL } from "../../data/demo/types";
import type { SavedFilters, SearchBasePath } from "./types";

export const BASE_TRANSACTIONS: Record<SearchBasePath, Array<ListingFilters["transactions"][number]>> = { "/buy": ["SALE"], "/rent": ["RENT", "FULL_DEPOSIT"] };
const MILLION = 1_000_000;

type Raw = Record<string, string | string[] | undefined>;

/** فقط رشته/آرایه‌ی رشته، کوتاه‌شده؛ هر چیز دیگر حذف می‌شود (ورودی کلاینت قابل اعتماد نیست) */
export function sanitizeParams(input: unknown): Raw {
  const out: Raw = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  for (const [k, v] of Object.entries(input as Record<string, unknown>).slice(0, 30)) {
    if (typeof v === "string") out[k.slice(0, 30)] = v.slice(0, 200);
    else if (Array.isArray(v)) out[k.slice(0, 30)] = v.filter((x): x is string => typeof x === "string").slice(0, 10).map((x) => x.slice(0, 200));
  }
  return out;
}

export function normalizeFilters(basePath: SearchBasePath, raw: Raw): SavedFilters {
  const parsed = parseListingParams(raw, { transactions: BASE_TRANSACTIONS[basePath] });
  const { sort: _s, page: _p, view: _v, ...rest } = parsed;
  void _s; void _p; void _v;
  // پارامتر type نباید نوع معامله را از صفحه‌ی خرید/اجاره بیرون ببرد
  const allowed = BASE_TRANSACTIONS[basePath];
  const transactions = rest.transactions.every((t) => allowed.includes(t)) ? rest.transactions : allowed;
  return { ...rest, transactions: [...transactions] };
}

export function hasCriteria(f: SavedFilters): boolean {
  return !!(f.neighborhood || f.kind || f.q || f.minPrice !== undefined || f.maxPrice !== undefined || f.minArea !== undefined || f.maxArea !== undefined || f.bedrooms !== undefined || f.amenities.length || f.nearMetro !== undefined || f.nearSchool !== undefined);
}

/** کلید پایدار برای تشخیص جست‌وجوی تکراری */
export function filtersKey(basePath: SearchBasePath, f: SavedFilters): string {
  const o = { b: basePath, t: [...f.transactions].sort(), n: f.neighborhood ?? null, k: f.kind ?? null, q: f.q ?? null, p: [f.minPrice ?? null, f.maxPrice ?? null], a: [f.minArea ?? null, f.maxArea ?? null], r: f.bedrooms ?? null, m: [...f.amenities].sort(), nm: f.nearMetro ?? null, ns: f.nearSchool ?? null };
  return JSON.stringify(o);
}

/** نام خوانا، مثل «خرید · نیاوران · آپارتمان · ۸۰ تا ۱۲۰ متر» */
export function describeFilters(basePath: SearchBasePath, f: SavedFilters): string {
  const parts: string[] = [basePath === "/buy" ? "خرید" : f.transactions.length === 1 && f.transactions[0] === "FULL_DEPOSIT" ? "رهن کامل" : f.transactions.length === 1 ? "اجاره" : "اجاره و رهن"];
  if (f.neighborhood) parts.push(f.neighborhood);
  if (f.kind) parts.push(KIND_LABEL[f.kind]);
  if (f.q) parts.push(`«${f.q}»`);
  if (f.minArea !== undefined || f.maxArea !== undefined) parts.push(f.minArea !== undefined && f.maxArea !== undefined ? `${formatNumber(f.minArea, 0)} تا ${formatNumber(f.maxArea, 0)} متر` : f.minArea !== undefined ? `از ${formatNumber(f.minArea, 0)} متر` : `تا ${formatNumber(f.maxArea as number, 0)} متر`);
  if (f.bedrooms !== undefined) parts.push(f.bedrooms >= 4 ? "۴ خواب و بیشتر" : `${formatNumber(f.bedrooms, 0)} خواب`);
  if (f.minPrice !== undefined || f.maxPrice !== undefined) parts.push(f.minPrice !== undefined && f.maxPrice !== undefined ? `${formatTomanShort(f.minPrice)} تا ${formatTomanShort(f.maxPrice)}` : f.minPrice !== undefined ? `از ${formatTomanShort(f.minPrice)}` : `تا ${formatTomanShort(f.maxPrice as number)}`);
  if (f.nearMetro !== undefined) parts.push(`تا ${formatNumber(f.nearMetro, 0)} متر از مترو`);
  if (f.nearSchool !== undefined) parts.push(`تا ${formatNumber(f.nearSchool, 0)} متر از مدرسه`);
  return parts.join(" · ").slice(0, 120);
}

/** نشانی نتایج (برای لینک در اعلان و فهرست). برعکسِ normalizeFilters. */
export function filtersToHref(basePath: SearchBasePath, f: SavedFilters): string {
  const sp = new URLSearchParams();
  if (f.transactions.length === 1 && f.transactions[0] === "FULL_DEPOSIT") sp.set("type", "full");
  if (f.transactions.length === 1 && f.transactions[0] === "RENT" && basePath === "/rent") sp.set("type", "rent");
  if (f.neighborhood) sp.set("neighborhood", f.neighborhood);
  if (f.kind) sp.set("kind", f.kind);
  if (f.q) sp.set("q", f.q);
  if (f.minPrice !== undefined) sp.set("minPrice", String(f.minPrice / MILLION));
  if (f.maxPrice !== undefined) sp.set("maxPrice", String(f.maxPrice / MILLION));
  if (f.minArea !== undefined) sp.set("minArea", String(f.minArea));
  if (f.maxArea !== undefined) sp.set("maxArea", String(f.maxArea));
  if (f.bedrooms !== undefined) sp.set("bedrooms", String(f.bedrooms));
  if (f.nearMetro !== undefined) sp.set("nearMetro", String(f.nearMetro));
  if (f.nearSchool !== undefined) sp.set("nearSchool", String(f.nearSchool));
  for (const a of f.amenities) sp.append("amenity", a);
  const s = sp.toString();
  return s ? `${basePath}?${s}` : basePath;
}
