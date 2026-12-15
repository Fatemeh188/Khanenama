import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { NEIGHBORHOOD_NAMES } from "@/data/neighborhoods";
import { isLiveData, getPropertyService } from "@/modules/property/container";

export const dynamic = "force-dynamic";

const STATIC = ["", "/buy", "/rent", "/map", "/agents", "/market", "/price-check", "/tools", "/about", "/contact", "/faq", "/terms", "/privacy"];

/** فقط آگهی‌های واقعیِ منتشرشده؛ در حالت نمایشی فقط صفحه‌های ثابت (داده‌ی نمونه ایندکس نشود). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages: MetadataRoute.Sitemap = STATIC.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly", priority: p === "" ? 1 : 0.6 }));
  pages.push(...NEIGHBORHOOD_NAMES.map((n) => ({ url: `${base}/neighborhoods/${encodeURIComponent(n)}`, changeFrequency: "weekly" as const, priority: 0.5 })));
  if (!isLiveData()) return pages;
  try {
    const items = await (await getPropertyService()).listPublished(2000);
    return [...pages, ...items.map((p) => ({ url: `${base}/properties/${p.id}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 }))];
  } catch {
    return pages;
  }
}
