import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import vm from "node:vm";

const ROOT = process.cwd();

// ───── Service Worker: هیچ مسیر خصوصی کش/مداخله نشود ─────
function loadSw() {
  const listeners: Record<string, (e: unknown) => void> = {};
  const fetched: string[] = [];
  const self = { location: { origin: "https://khanenama.test" }, addEventListener: (t: string, f: (e: unknown) => void) => { listeners[t] = f; }, skipWaiting: () => undefined, clients: { claim: () => undefined } };
  const ctx = vm.createContext({ self, URL, Request, caches: { open: async () => ({ add: async () => undefined, match: async () => undefined, put: () => undefined }), keys: async () => [], match: async () => undefined, delete: async () => true }, fetch: async (r: { url: string }) => { fetched.push(r.url); return new Response("x"); }, Response });
  vm.runInContext(readFileSync(join(ROOT, "public/sw.js"), "utf8"), ctx);
  /** true اگر SW درخواست را به دست گرفته (respondWith) */
  const handles = (path: string, method = "GET", mode = "navigate") => {
    let handled = false;
    listeners.fetch!({ request: { method, url: `https://khanenama.test${path}`, mode }, respondWith: () => { handled = true; } });
    return handled;
  };
  return { handles };
}

test("SW: مسیرهای خصوصی هرگز توسط SW دست‌کاری نمی‌شوند", () => {
  const { handles } = loadSw();
  for (const p of ["/api/auth/me", "/dashboard", "/dashboard/notifications", "/admin", "/admin/users", "/moderation/reports", "/agent", "/agent/apply", "/login", "/account/favorites"]) {
    assert.equal(handles(p), false, p);
  }
});
test("SW: «/agents» (فهرست عمومی) با «/agent» (پنل) اشتباه گرفته نمی‌شود", () => {
  const { handles } = loadSw();
  assert.equal(handles("/agents"), true);
  assert.equal(handles("/agent"), false);
});
test("SW: فقط GET هم‌مبدأ؛ static و ناوبری عمومی را می‌گیرد", () => {
  const { handles } = loadSw();
  assert.equal(handles("/", "POST"), false);
  assert.equal(handles("/_next/static/chunks/a.js", "GET", "no-cors"), true);
  assert.equal(handles("/icons/icon-192.png", "GET", "no-cors"), true);
  assert.equal(handles("/buy"), true);
  assert.equal(handles("/some.json", "GET", "cors"), false); // غیر-ناوبری و غیر-static
});
test("SW: هر صفحه‌ی خصوصی موجود در src/app پوشش داده شده است", () => {
  const sw = readFileSync(join(ROOT, "public/sw.js"), "utf8");
  for (const seg of ["dashboard", "admin", "moderation", "agent", "login", "account", "api"]) assert.ok(sw.includes(`"/${seg}"`), seg);
});

// ───── ممیزی ایستای مسیرهای API ─────
function routes(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? routes(p) : n === "route.ts" ? [p] : []; });
}
const API = join(ROOT, "src/app/api");
const files = routes(API).map((f) => ({ path: relative(API, f).split(sep).join("/"), src: readFileSync(f, "utf8") }));
const methods = (src: string) => [...src.matchAll(/export (?:const|async function|function) (GET|POST|PUT|PATCH|DELETE)\b/g)].map((m) => m[1]!);
const SAME_ORIGIN = /authedMutation|mutate\(|assertSameOrigin/;
const REQUIRES_USER = /authedMutation|mutate\(|getCurrentUser/;
const PUBLIC_MUTATIONS = new Set(["auth/otp/request/route.ts", "auth/otp/verify/route.ts", "auth/logout/route.ts"]);

test("API: مسیرها پیدا شدند", () => assert.ok(files.length >= 25));
test("API: هر مسیر تغییردهنده بررسی هم‌مبدأ دارد (CSRF)", () => {
  for (const f of files) if (methods(f.src).some((m) => m !== "GET")) assert.match(f.src, SAME_ORIGIN, f.path);
});
test("API: هر مسیر تغییردهنده جز ورود/خروج نیازمند کاربر واردشده است", () => {
  for (const f of files) if (methods(f.src).some((m) => m !== "GET") && !PUBLIC_MUTATIONS.has(f.path)) assert.match(f.src, REQUIRES_USER, f.path);
});
test("API: مسیرهای admin/moderation حتماً از پوشش احراز هویت استفاده می‌کنند", () => {
  for (const f of files.filter((x) => x.path.startsWith("admin/") || x.path.startsWith("moderation/"))) assert.match(f.src, /authedMutation|mutate\(/, f.path);
});
test("API: مسیرهای ورود/OTP محدودیت نرخ دارند", () => {
  for (const p of ["auth/otp/request/route.ts", "auth/otp/verify/route.ts"]) assert.match(files.find((f) => f.path === p)!.src, /enforceRateLimit/, p);
});
test("API: همه‌ی مسیرها force-dynamic‌اند (هرگز کش نمی‌شوند)", () => {
  for (const f of files) assert.match(f.src, /export const dynamic = "force-dynamic"/, f.path);
});
test("API: GET های بدون ورود فقط health/cron‌اند و cron راز دارد", () => {
  const gets = files.filter((f) => methods(f.src).includes("GET")).map((f) => f.path).sort();
  assert.deepEqual(gets, ["auth/me/route.ts", "cron/reminders/route.ts", "health/route.ts"]);
  assert.match(files.find((f) => f.path === "cron/reminders/route.ts")!.src, /CRON_SECRET/);
});
test("API: هیچ مسیری راز یا خطای خام را برنمی‌گرداند", () => {
  for (const f of files) { assert.doesNotMatch(f.src, /e\.stack|error\.stack|process\.env\.(SESSION_SECRET|DATABASE_URL|R2_SECRET)/, f.path); }
});
