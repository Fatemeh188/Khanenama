import { test } from "node:test";
import assert from "node:assert/strict";
import { checkProductionEnv as c } from "./env-check.ts";

const good = { SESSION_SECRET: "x".repeat(40), DATABASE_URL: "postgresql://u:p@h/db", DIRECT_URL: "postgresql://u:p@h/db", R2_ACCOUNT_ID: "a", R2_ACCESS_KEY_ID: "b", R2_SECRET_ACCESS_KEY: "c", R2_BUCKET: "d", R2_PUBLIC_URL: "https://pub-1.r2.dev", CRON_SECRET: "y".repeat(20), UPSTASH_REDIS_REST_URL: "https://u", UPSTASH_REDIS_REST_TOKEN: "t", KAVENEGAR_API_KEY: "k" };
const keys = (e: Record<string, string | undefined>, level: "error" | "warn") => c(e).filter((i) => i.level === level).map((i) => i.key);

test("پیکربندی کامل ⇒ بدون خطا و هشدار", () => assert.deepEqual(c(good), []));
test("راز کوتاه/خالی و DB ناموجود ⇒ خطا", () => assert.deepEqual(keys({}, "error"), ["SESSION_SECRET", "DATABASE_URL", "KAVENEGAR_API_KEY"]));
test("AUTO_APPROVE=true ⇒ خطا؛ DEMO_SHOW_OTP=true ⇒ هشدار", () => {
  assert.ok(keys({ ...good, AUTO_APPROVE: "true" }, "error").includes("AUTO_APPROVE"));
  assert.deepEqual(keys({ ...good, DEMO_SHOW_OTP: "true" }, "warn"), ["DEMO_SHOW_OTP"]);
  const demo = { ...good, KAVENEGAR_API_KEY: "", DEMO_SHOW_OTP: "true" };
  assert.deepEqual(keys(demo, "error"), []);
  assert.deepEqual(keys(demo, "warn"), ["DEMO_SHOW_OTP"]);
});
test("R2 ناقص ⇒ خطا؛ R2_PUBLIC_URL باید https بدون اسلش پایانی باشد", () => {
  assert.ok(keys({ ...good, R2_BUCKET: "" }, "error").includes("R2_*"));
  assert.ok(keys({ ...good, R2_PUBLIC_URL: "https://x.dev/" }, "error").includes("R2_PUBLIC_URL"));
  assert.ok(keys({ ...good, R2_PUBLIC_URL: "http://x.dev" }, "error").includes("R2_PUBLIC_URL"));
});
test("آدرس استایل نقشه‌ی غیر https ⇒ خطا", () => {
  assert.ok(keys({ ...good, NEXT_PUBLIC_MAP_STYLE_URL: "http://x.example/s.json" }, "error").includes("NEXT_PUBLIC_MAP_STYLE_URL"));
});
test("CRON/Upstash نبود ⇒ فقط هشدار", () => {
  const e = { ...good, CRON_SECRET: "short", UPSTASH_REDIS_REST_URL: "" };
  assert.deepEqual(keys(e, "error"), []);
  assert.deepEqual(keys(e, "warn"), ["CRON_SECRET", "UPSTASH_*"]);
});
