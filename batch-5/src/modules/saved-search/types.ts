import type { ListingFilters } from "../../lib/listing-query";

export type SavedFilters = Omit<ListingFilters, "sort" | "page" | "view">;
export type SearchBasePath = "/buy" | "/rent";

export interface SavedSearch {
  id: string;
  userId: string;
  name: string;
  basePath: SearchBasePath;
  filters: SavedFilters;
  createdAt: Date;
  /** آگهی‌های منتشرشده پس از این لحظه «جدید» حساب می‌شوند */
  lastCheckedAt: Date;
}

export interface SavedSearchStore {
  create(s: Omit<SavedSearch, "id">): Promise<SavedSearch>;
  listByUser(userId: string): Promise<SavedSearch[]>;
  countByUser(userId: string): Promise<number>;
  /** فقط اگر متعلق به همین کاربر باشد (ضد IDOR) */
  delete(userId: string, id: string): Promise<boolean>;
  /** برای کران اعلان (بدون هویت کاربر جز شناسه) */
  listAll(limit: number): Promise<SavedSearch[]>;
  markChecked(ids: string[], at: Date): Promise<void>;
}
