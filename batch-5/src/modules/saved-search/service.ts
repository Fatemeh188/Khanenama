import type { NearestFn } from "../poi";
import type { User } from "../auth/types";
import { PropertyError } from "../property/types";
import { matchesListing } from "../../lib/listing-query";
import type { DemoProperty } from "../../data/demo/types";
import { BASE_TRANSACTIONS, describeFilters, filtersKey, filtersToHref, hasCriteria, normalizeFilters, sanitizeParams } from "./filters";
import type { SavedSearch, SavedSearchStore, SearchBasePath } from "./types";

export const MAX_SAVED_SEARCHES = 10;
const MAX_ALERT_SEARCHES = 5000;

export interface AlertCandidate { listing: DemoProperty; publishedAt: Date; ownerId: string }
export interface AlertNotification { userId: string; type: "search.alert"; title: string; body: string; href: string }

export class SavedSearchService {
  private readonly now: () => Date;
  constructor(private readonly deps: { store: SavedSearchStore; now?: () => Date }) { this.now = deps.now ?? (() => new Date()); }

  async save(user: User | null | undefined, basePath: unknown, params: unknown): Promise<SavedSearch> {
    if (!user || user.status !== "ACTIVE") throw new PropertyError("UNAUTHENTICATED", "برای ذخیره‌ی جست‌وجو وارد شوید.");
    if (typeof basePath !== "string" || !(basePath in BASE_TRANSACTIONS)) throw new PropertyError("VALIDATION", "نوع جست‌وجو نامعتبر است.");
    const base = basePath as SearchBasePath;
    const filters = normalizeFilters(base, sanitizeParams(params));
    if (!hasCriteria(filters)) throw new PropertyError("VALIDATION", "برای ذخیره، دست‌کم یک فیلتر (محله، نوع ملک، قیمت و…) را انتخاب کنید.");
    const key = filtersKey(base, filters);
    const mine = await this.deps.store.listByUser(user.id);
    if (mine.some((s) => filtersKey(s.basePath, s.filters) === key)) throw new PropertyError("CONFLICT", "این جست‌وجو قبلاً ذخیره شده است.");
    if (mine.length >= MAX_SAVED_SEARCHES) throw new PropertyError("LIMIT", `حداکثر ${MAX_SAVED_SEARCHES} جست‌وجوی ذخیره‌شده مجاز است. موارد قدیمی را حذف کنید.`);
    const now = this.now();
    return this.deps.store.create({ userId: user.id, name: describeFilters(base, filters), basePath: base, filters, createdAt: now, lastCheckedAt: now });
  }

  list(user: User) { return this.deps.store.listByUser(user.id); }

  async remove(user: User, id: string): Promise<void> {
    if (!(await this.deps.store.delete(user.id, String(id).slice(0, 64)))) throw new PropertyError("NOT_FOUND", "مورد پیدا نشد.");
  }

  /**
   * کار روزانه: برای هر جست‌وجو، آگهی‌های منتشرشده پس از آخرین بررسی و مطابق فیلتر را می‌یابد و حداکثر یک اعلان می‌دهد.
   * آگهی‌های خود کاربر شمرده نمی‌شوند. شکست یک اعلان بقیه را متوقف نمی‌کند.
   * ⚠️ آگهی تمدیدشده/ویرایش‌شده‌ی دوباره‌تأییدشده (publishedAt جدید) ممکن است یک‌بار دیگر «جدید» به نظر برسد.
   */
  async runAlerts(candidates: readonly AlertCandidate[], notify: (n: AlertNotification) => Promise<void>, nearest?: NearestFn): Promise<{ checked: number; notified: number }> {
    const now = this.now();
    const searches = await this.deps.store.listAll(MAX_ALERT_SEARCHES);
    let notified = 0;
    for (const s of searches) {
      const fresh = candidates.filter((c) => c.publishedAt > s.lastCheckedAt && c.publishedAt <= now && c.ownerId !== s.userId && matchesListing(c.listing, { ...s.filters, sort: "newest", page: 1, view: "grid" }, nearest));
      if (fresh.length === 0) continue;
      const titles = fresh.slice(0, 2).map((c) => c.listing.title).join("، ");
      try {
        await notify({ userId: s.userId, type: "search.alert", title: `${fresh.length} آگهی جدید برای «${s.name}»`.slice(0, 120), body: `${titles}${fresh.length > 2 ? " و ..." : ""}`, href: filtersToHref(s.basePath, s.filters) });
        notified++;
      } catch { /* best-effort */ }
    }
    await this.deps.store.markChecked(searches.map((s) => s.id), now);
    return { checked: searches.length, notified };
  }
}
