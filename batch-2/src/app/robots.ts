import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** پنل‌ها، API و صفحات شخصی نباید ایندکس شوند. */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/moderation", "/dashboard", "/account", "/login", "/agent"] }], sitemap: `${siteUrl()}/sitemap.xml` };
}
