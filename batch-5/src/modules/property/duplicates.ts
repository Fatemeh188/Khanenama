import type { Property } from "./types";

type Sub = Pick<Property, "id" | "neighborhood" | "kind" | "transaction" | "area" | "bedrooms" | "floor" | "price" | "monthlyRent" | "deposit">;

const value = (p: Sub) => (p.transaction === "SALE" ? p.price : p.transaction === "RENT" ? p.monthlyRent : p.deposit);
const near = (a: number, b: number, tol: number) => Math.max(a, b) > 0 && Math.abs(a - b) / Math.max(a, b) <= tol;

/**
 * آگهی‌های «احتمالاً تکراری»: همان محله/نوع ملک/نوع معامله/اتاق، متراژ و مبلغ در ±۴٪ (و طبقه، اگر هر دو ثبت شده باشد، برابر).
 * فقط راهنمای ناظر است؛ هیچ تصمیم خودکاری از آن گرفته نمی‌شود.
 */
export function findDuplicates<T extends Sub>(subject: Sub, others: readonly T[]): T[] {
  const sv = value(subject);
  if (sv === null || sv === undefined) return [];
  return others.filter((o) => {
    if (o.id === subject.id) return false;
    const ov = value(o);
    if (ov === null || ov === undefined) return false;
    if (o.neighborhood !== subject.neighborhood || o.kind !== subject.kind || o.transaction !== subject.transaction || o.bedrooms !== subject.bedrooms) return false;
    if (subject.floor != null && o.floor != null && subject.floor !== o.floor) return false;
    return near(o.area, subject.area, 0.04) && near(ov, sv, 0.04);
  });
}
