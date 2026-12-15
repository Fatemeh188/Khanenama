import type { TransactionType } from "../../data/demo/types";

export interface PriceChange { propertyId: string; at: Date; from: number; to: number }
export interface PriceHistoryStore {
  record(c: PriceChange): Promise<void>;
  list(propertyId: string, limit: number): Promise<PriceChange[]>;
}

/** مبلغ اصلیِ آگهی: فروش→قیمت، اجاره→اجاره‌ی ماهانه، رهن کامل→رهن. */
export function primaryValue(p: { transaction: TransactionType; price: number | null; monthlyRent: number | null; deposit: number | null }): number | null {
  return p.transaction === "SALE" ? p.price : p.transaction === "RENT" ? p.monthlyRent : p.deposit;
}

/** درصد تغییر با یک رقم اعشار؛ مبدأ نامعتبر → null */
export function changePercent(from: number, to: number): number | null {
  return from > 0 && Number.isFinite(from) && Number.isFinite(to) ? Math.round(((to / from) - 1) * 1000) / 10 : null;
}

export class InMemoryPriceHistoryStore implements PriceHistoryStore {
  private rows: PriceChange[] = [];
  async record(c: PriceChange) { this.rows.push({ ...c }); }
  async list(propertyId: string, limit: number) { return this.rows.filter((r) => r.propertyId === propertyId).sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit).map((r) => ({ ...r })); }
}
