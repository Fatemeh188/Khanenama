/** آدرس پایه‌ی سایت برای sitemap، پیش‌نمایش اشتراک و داده‌ی ساختاریافته. env قابل تزریق برای تست. */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  const explicit = env.SITE_URL?.trim();
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const raw = explicit || (vercel ? `https://${vercel}` : "http://localhost:3000");
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("bad protocol");
    return u.origin; // بدون مسیر و اسلش پایانی
  } catch {
    return "http://localhost:3000";
  }
}
