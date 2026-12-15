import { defineConfig, devices } from "@playwright/test";

/**
 * E2E روی نسخه‌ی production محلی در «حالت نمایشی» (بدون DATABASE_URL): داده‌ی درون‌حافظه + کد OTP در پاسخ.
 * اجرا: npm run build && npm run e2e   (یک‌بار: npm run e2e:install)
 */
const PORT = 3100;
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false, // حالت درون‌حافظه بین تست‌ها مشترک است
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${PORT}`, locale: "fa-IR", timezoneId: "Asia/Tehran", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "tablet", use: { ...devices["iPad (gen 7)"], browserName: "chromium" } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: { SESSION_SECRET: "e2e-secret-e2e-secret-e2e-secret-e2e!", DEMO_SHOW_OTP: "true", DATABASE_URL: "" },
  },
});
