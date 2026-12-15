import { test, expect } from "@playwright/test";

test.describe("سایت عمومی", () => {
  test("صفحه‌ی اصلی: فارسی، راست‌به‌چپ، قابل دسترس", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("link", { name: "پرش به محتوای اصلی" })).toHaveCount(1);
    await expect(page.locator("main#main")).toBeVisible();
  });

  test("صفحه‌های عمومی اصلی بدون خطا باز می‌شوند", async ({ page }) => {
    for (const path of ["/buy", "/rent", "/agents", "/market", "/price-check", "/compare", "/faq", "/about", "/contact", "/terms", "/privacy", "/offline"]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBeLessThan(400);
      await expect(page.locator("h1").first(), path).toBeVisible();
    }
  });

  test("صفحه‌ی ناموجود ⇒ ۴۰۴ فارسی", async ({ page }) => {
    const res = await page.goto("/this-page-does-not-exist");
    expect(res?.status()).toBe(404);
  });

  test("هیچ سرریز افقی در موبایل/تبلت", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});

test.describe("PWA و امنیت پایه", () => {
  test("manifest معتبر و قابل نصب", async ({ request }) => {
    const res = await request.get("/manifest.webmanifest");
    expect(res.ok()).toBeTruthy();
    const m = await res.json();
    expect(m.display).toBe("standalone");
    expect(m.lang).toBe("fa");
    expect(m.dir).toBe("rtl");
    const sizes = m.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    expect(m.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBeTruthy();
    for (const i of m.icons) expect((await request.get(i.src)).ok(), i.src).toBeTruthy();
  });

  test("Service Worker قابل دریافت و بدون کش طولانی", async ({ request }) => {
    const res = await request.get("/sw.js");
    expect(res.ok()).toBeTruthy();
    expect(res.headers()["cache-control"]).toContain("no-cache");
  });

  test("هدرهای امنیتی و CSP", async ({ request }) => {
    const h = (await request.get("/")).headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["content-security-policy"]).not.toContain("unsafe-eval");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["strict-transport-security"]).toBeTruthy();
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("robots.txt پنل‌ها را مسدود می‌کند؛ health بدون جزئیات", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    for (const p of ["/admin", "/moderation", "/dashboard", "/api/"]) expect(robots).toContain(p);
    const health = await request.get("/api/health");
    expect(await health.json()).toEqual({ ok: true, service: "khanenama" });
    expect(health.headers()["cache-control"]).toContain("no-store");
  });

  test("CSP مانع بارگذاری صفحه‌ی اصلی نمی‌شود (بدون خطای CSP در کنسول)", async ({ page }) => {
    const violations: string[] = [];
    page.on("console", (m) => { if (/content security policy/i.test(m.text())) violations.push(m.text()); });
    await page.goto("/");
    await page.goto("/buy");
    expect(violations).toEqual([]);
  });
});
