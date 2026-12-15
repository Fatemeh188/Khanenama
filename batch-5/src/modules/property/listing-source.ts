import { DEMO_PROPERTIES, getProperty } from "../../data/demo/properties";
import type { DemoProperty } from "../../data/demo/types";
import { getCurrentUser } from "../auth/current-user";
import type { User } from "../auth/types";
import { getPropertyService, isLiveData } from "./container";
import { toListing } from "./listing-map";
import type { Property } from "./types";

/**
 * منبع واحد داده‌ی آگهی برای صفحه‌ها:
 *  - DATABASE_URL تنظیم نباشد → فقط داده‌ی نمایشی (با برچسب «داده‌ی نمایشی»)
 *  - تنظیم باشد → فقط آگهی‌های منتشرشده‌ی واقعی (نمای عمومی؛ آدرس/مختصات دقیق حذف‌شده)
 */
export async function loadListings(): Promise<DemoProperty[]> {
  if (!isLiveData()) return DEMO_PROPERTIES;
  return (await (await getPropertyService()).listPublished(500)).map(toListing);
}

export interface ListingDetail {
  item: DemoProperty;
  live: boolean;
  /** فقط برای آگهی واقعی */
  property?: Property;
  isOwner: boolean;
  canSeePrivate: boolean;
}

export async function loadListing(id: string, viewer?: User | null): Promise<ListingDetail | null> {
  if (!isLiveData()) {
    const item = getProperty(id);
    return item ? { item, live: false, isOwner: false, canSeePrivate: false } : null;
  }
  const r = await (await getPropertyService()).getForViewer(viewer ?? (await getCurrentUser()), id);
  return r ? { item: toListing(r.property), live: true, property: r.property, isOwner: r.isOwner, canSeePrivate: r.canSeePrivate } : null;
}

/** شناسه‌ی علاقه‌مندی‌های کاربر فعلی (برای قلب کارت‌ها) */
export async function loadFavoriteState(): Promise<{ signedIn: boolean; ids: Set<string> }> {
  if (!isLiveData()) return { signedIn: !!(await getCurrentUser()), ids: new Set() };
  const user = await getCurrentUser();
  return { signedIn: !!user, ids: user ? await (await getPropertyService()).favoriteIds(user) : new Set() };
}
