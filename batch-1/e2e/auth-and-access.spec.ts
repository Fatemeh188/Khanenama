import { test, expect, type Page } from "@playwright/test";

const PHONE = "09125550123";

const toEn = (s: string) => s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));

async function login(page: Page, phone = PHONE) {
  await page.goto("/login");
  await page.locator("#phone").fill(phone);
  await page.getByRole("button", { name: "ارسال کد تأیید" }).click();
  // در حالت نمایشی کد در همان صفحه نشان داده می‌شود
  const code = toEn((await page.getByRole("note").locator("bdi").textContent()) ?? "").replace(/\D/g, "");
  expect(code).toHaveLength(6);
  await page.locator("#code").fill(code);
  await page.getByRole("button", { name: "ورود", exact: true }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

test.describe("دسترسی مهمان", () => {
  for (const path of ["/dashboard", "/account", "/admin", "/moderation", "/agent"]) {
    test(`${path} ⇒ هدایت به ورود`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    });
  }

  test("API تغییردهنده بدون ورود ⇒ ۴۰۱ یا ۴۰۳", async ({ request }) => {
    const res = await request.post("/api/properties", { data: {}, headers: { Origin: "http://localhost:3100" } });
    expect([401, 403]).toContain(res.status());
  });

  test("CSRF: درخواست با Origin بیگانه رد می‌شود", async ({ request }) => {
    const res = await request.post("/api/favorites", { data: { propertyId: "x" }, headers: { Origin: "https://evil.example" } });
    expect([401, 403]).toContain(res.status());
    expect((await res.json()).ok).toBe(false);
  });

  test("API پنل‌ها بدون ورود در دسترس نیست", async ({ request }) => {
    for (const url of ["/api/admin/users/x/status", "/api/admin/users/x/roles", "/api/moderation/reports/x"]) {
      const res = await request.post(url, { data: {}, headers: { Origin: "http://localhost:3100" } });
      expect([401, 403], url).toContain(res.status());
    }
  });

  test("cron بدون راز ⇒ غیرفعال/غیرمجاز", async ({ request }) => {
    expect([401, 503]).toContain((await request.get("/api/cron/reminders")).status());
  });
});

test.describe("کاربر عادی", () => {
  test("ورود با OTP؛ داشبورد باز می‌شود؛ پنل مدیر و ناظر بسته است", async ({ page }) => {
    await login(page);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard/);
    await page.goto("/admin");
    await expect(page).not.toHaveURL(/\/admin/);
    await page.goto("/moderation");
    await expect(page).not.toHaveURL(/\/moderation/);
  });

  test("خروج نشست را می‌بندد", async ({ page, request }) => {
    await login(page, "09125550124");
    const res = await page.request.post("/api/auth/logout", { headers: { Origin: "http://localhost:3100" } });
    expect(res.ok()).toBeTruthy();
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
    void request;
  });
});
