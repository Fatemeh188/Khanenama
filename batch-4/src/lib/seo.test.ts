import { test } from "node:test";
import assert from "node:assert/strict";
import { siteUrl } from "./site.ts";
import { buildListingJsonLd, safeJsonLd, shareLinks } from "./seo.ts";
import type { DemoProperty } from "../data/demo/types.ts";

test("siteUrl: اولویت SITE_URL، سپس Vercel، سپس localhost؛ مسیر و پروتکل خطرناک حذف", () => {
  assert.equal(siteUrl({ SITE_URL: "https://khanenama.ir/path/" }), "https://khanenama.ir");
  assert.equal(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "khanenama.vercel.app" }), "https://khanenama.vercel.app");
  assert.equal(siteUrl({}), "http://localhost:3000");
  assert.equal(siteUrl({ SITE_URL: "javascript:alert(1)" }), "http://localhost:3000");
  assert.equal(siteUrl({ SITE_URL: "not a url" }), "http://localhost:3000");
});
test("safeJsonLd: بستن تگ اسکریپت ممکن نیست", () => {
  const s = safeJsonLd({ a: "</script><script>alert(1)</script>" });
  assert.ok(!s.includes("</script>") && !s.includes("<"));
  assert.equal(JSON.parse(s).a, "</script><script>alert(1)</script>");
});
const p = { id: "abc", title: "آپارتمان", description: "توضیح", transaction: "SALE", price: 5_000_000_000, area: 90, bedrooms: 2, city: "تهران", neighborhood: "نیاوران", images: ["/uploads/a.webp"] } as unknown as DemoProperty;
test("JSON-LD آگهی: آدرس مطلق، قیمت، بدون مختصات/آدرس دقیق", () => {
  const j = buildListingJsonLd(p, "https://x.test") as Record<string, any>;
  assert.equal(j.url, "https://x.test/properties/abc");
  assert.equal(j.image, "https://x.test/uploads/a.webp");
  assert.equal(j.offers.price, 5_000_000_000);
  assert.ok(!JSON.stringify(j).includes("lat") && !JSON.stringify(j).includes("geo"));
});
test("لینک اشتراک کدگذاری می‌شود", () => {
  const l = shareLinks("https://x.test/p?a=1&b=2", "عنوان & متن");
  assert.ok(l.telegram.includes(encodeURIComponent("https://x.test/p?a=1&b=2")) && !l.telegram.includes(" "));
  assert.ok(l.whatsapp.startsWith("https://wa.me/?text="));
});
