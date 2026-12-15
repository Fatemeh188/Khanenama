import type { User } from "../auth/types";
import type { OwnerStats, StatsStore } from "./types";

const DAY_MS = 86_400_000;
const TEHRAN_OFFSET_MS = 3.5 * 3600_000;

/** روز تقویمی تهران به‌صورت YYYY-MM-DD (UTC+03:30 ثابت، مثل بقیه‌ی سامانه) */
export const tehranDay = (d: Date): string => new Date(d.getTime() + TEHRAN_OFFSET_MS).toISOString().slice(0, 10);
export const addDays = (day: string, n: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/** خزنده‌ها و پیش‌بارگذاری بازدید حساب نمی‌شوند. */
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python-requests|headless|lighthouse/i;
export const isBot = (ua: string | null | undefined): boolean => !ua || BOT.test(ua);

export class StatsService {
  constructor(private readonly store: StatsStore, private readonly now: () => Date = () => new Date()) {}

  /** ثبت بازدید. بازدید مالک و خزنده شمرده نمی‌شود. شکست ثبت هرگز صفحه را خراب نمی‌کند. */
  async recordView(a: { propertyId: string; ownerId: string; viewer: User | null | undefined; userAgent: string | null | undefined }): Promise<boolean> {
    if (isBot(a.userAgent) || (a.viewer && a.viewer.id === a.ownerId)) return false;
    try { await this.store.increment(a.propertyId, tehranDay(this.now())); return true; } catch { return false; }
  }

  /** آمار یک آگهی؛ فقط خودِ مالک (ownerId باید با کاربر برابر باشد). */
  async ownerStats(user: User, ownerId: string, propertyId: string): Promise<OwnerStats> {
    if (user.id !== ownerId) throw new Error("forbidden");
    const today = tehranDay(this.now());
    const from14 = addDays(today, -13);
    const rows = await this.store.series(propertyId, from14, today);
    const byDay = new Map(rows.map((r) => [r.day, r.views]));
    const last14 = Array.from({ length: 14 }, (_, i) => { const day = addDays(from14, i); return { day, views: byDay.get(day) ?? 0 }; });
    const [s30, tot] = await Promise.all([this.store.sumSince([propertyId], addDays(today, -29)), this.store.totals([propertyId])]);
    return { views7: last14.slice(7).reduce((s, r) => s + r.views, 0), views30: s30[propertyId] ?? 0, total: tot[propertyId] ?? 0, last14 };
  }

  /** بازدید ۳۰ روز اخیر چند آگهی (فقط شناسه‌هایی که صاحب‌شان درخواست‌کننده است باید پاس شوند) */
  views30For(ids: string[]) { return this.store.sumSince(ids, addDays(tehranDay(this.now()), -29)); }
}
