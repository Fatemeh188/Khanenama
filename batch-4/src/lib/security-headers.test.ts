import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCsp, securityHeaders } from "./security-headers.ts";

test("CSP production: بدون eval، بدون قاب، object ممنوع، HTTPS اجباری", () => {
  const c = buildCsp();
  assert.ok(!c.includes("unsafe-eval"));
  assert.ok(c.includes("frame-ancestors 'none'") && c.includes("object-src 'none'") && c.includes("base-uri 'self'"));
  assert.ok(c.includes("upgrade-insecure-requests"));
  assert.ok(c.includes("default-src 'self'"));
});
test("CSP dev: eval و ws مجاز", () => {
  const c = buildCsp({ dev: true });
  assert.ok(c.includes("'unsafe-eval'") && c.includes("ws:") && !c.includes("upgrade-insecure"));
});
test("CSP: میزبان تصویر R2 اضافه می‌شود و میزبان دلخواه نه", () => {
  const c = buildCsp({ imageHosts: ["https://cdn.example.com"] });
  assert.ok(c.includes("https://cdn.example.com") && !c.includes("evil"));
});
test("securityHeaders شامل همه‌ی هدرهای کلیدی", () => {
  const keys = securityHeaders().map((h) => h.key);
  for (const k of ["Content-Security-Policy", "X-Content-Type-Options", "X-Frame-Options", "Strict-Transport-Security", "Referrer-Policy", "Permissions-Policy"]) assert.ok(keys.includes(k), k);
});
