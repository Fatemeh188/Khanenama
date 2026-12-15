import type { DemoProperty } from "../../data/demo/types";
import type { PricedListing } from "./types";

/** نگاشت آگهی به رکورد قیمت. زمان انتشار فقط برای آگهی واقعی معتبر است (در داده‌ی نمایشی نامعلوم). */
export function toPriced(p: DemoProperty): PricedListing | null {
  const value = p.transaction === "SALE" ? p.price : p.transaction === "RENT" ? p.monthlyRent : p.deposit;
  if (!value || value <= 0 || p.area <= 0) return null;
  return { id: p.id, transaction: p.transaction, kind: p.kind, neighborhood: p.neighborhood, district: p.district, area: p.area, bedrooms: p.bedrooms, age: p.age, value, publishedAt: p.live ? new Date(p.publishedOrder) : null };
}
