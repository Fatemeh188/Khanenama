import { test } from "node:test";
import assert from "node:assert/strict";
import { parseListingParams, queryListings, buildQuery, primaryPrice } from "./listing-query.ts";
import { DEMO_PROPERTIES } from "../data/demo/properties.ts";
import { DEMO_AGENTS } from "../data/demo/agents.ts";

const SALE = { transactions: ["SALE" as const] };
const RENT = { transactions: ["RENT" as const, "FULL_DEPOSIT" as const] };

test("پارامتر پیش‌فرض: فقط فروش، جدیدترین، صفحه‌ی ۱", () => {
  const f = parseListingParams({}, SALE);
  const r = queryListings(DEMO_PROPERTIES, f);
  assert.ok(r.items.every((p) => p.transaction === "SALE"));
  assert.equal(r.page, 1);
  assert.ok(r.items[0]!.publishedOrder >= r.items[1]!.publishedOrder);
});

test("صفحه‌بندی: ۶ مورد در هر صفحه و صفحه‌ی نامعتبر کلمپ می‌شود", () => {
  const all = queryListings(DEMO_PROPERTIES, parseListingParams({}, SALE));
  assert.equal(all.total, 6);
  assert.equal(all.pageCount, 1);
  const f = parseListingParams({ page: "99" }, SALE);
  assert.equal(queryListings(DEMO_PROPERTIES, f).page, 1);
  const small = queryListings(DEMO_PROPERTIES, parseListingParams({}, SALE), 4);
  assert.equal(small.pageCount, 2);
  assert.equal(small.items.length, 4);
});

test("فیلتر محله، اتاق و متراژ (ارقام فارسی هم پذیرفته می‌شود)", () => {
  const f = parseListingParams({ neighborhood: "سعادت‌آباد", bedrooms: "۳" }, SALE);
  const r = queryListings(DEMO_PROPERTIES, f);
  assert.deepEqual(r.items.map((p) => p.id), ["p-saadat-140"]);
  const f2 = parseListingParams({ area: "80-120" }, SALE);
  assert.ok(queryListings(DEMO_PROPERTIES, f2).items.every((p) => p.area >= 80 && p.area <= 120));
});

test("فیلتر قیمت (میلیون تومان) برای اجاره", () => {
  const f = parseListingParams({ minPrice: "25", maxPrice: "40" }, RENT);
  const r = queryListings(DEMO_PROPERTIES, f);
  assert.ok(r.total > 0);
  assert.ok(r.items.every((p) => primaryPrice(p) >= 25e6 && primaryPrice(p) <= 40e6));
});

test("type=full فقط رهن کامل", () => {
  const r = queryListings(DEMO_PROPERTIES, parseListingParams({ type: "full" }, RENT));
  assert.ok(r.total > 0 && r.items.every((p) => p.transaction === "FULL_DEPOSIT"));
});

test("امکانات: همه‌ی موارد انتخابی باید وجود داشته باشد", () => {
  const f = parseListingParams({ amenity: ["parking", "storage"] }, SALE);
  assert.ok(queryListings(DEMO_PROPERTIES, f).items.every((p) => p.amenities.includes("parking") && p.amenities.includes("storage")));
});

test("مرتب‌سازی قیمت و امتیاز", () => {
  const asc = queryListings(DEMO_PROPERTIES, parseListingParams({ sort: "price-asc" }, SALE)).items.map(primaryPrice);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  const rate = queryListings(DEMO_PROPERTIES, parseListingParams({ sort: "rating" }, SALE)).items;
  assert.ok(rate[0]!.rating >= rate[rate.length - 1]!.rating);
});

test("ورودی مخرب/نامعتبر بی‌اثر است", () => {
  const f = parseListingParams({ sort: "DROP TABLE", page: "-3", minArea: "abc", bedrooms: "999", q: "x".repeat(500) }, SALE);
  assert.equal(f.sort, "newest");
  assert.equal(f.page, 1);
  assert.equal(f.minArea, undefined);
  assert.equal(f.bedrooms, 4);
  assert.equal(f.q?.length, 80);
});

test("فیلتر نوع ملک و مقدار نامعتبر", () => {
  const v = queryListings(DEMO_PROPERTIES, parseListingParams({ kind: "villa" }, SALE));
  assert.ok(v.total >= 1 && v.items.every((p) => p.kind === "villa"));
  assert.equal(parseListingParams({ kind: "castle" }, SALE).kind, undefined);
});

test("جستجوی متنی", () => {
  const r = queryListings(DEMO_PROPERTIES, parseListingParams({ q: "ویلا" }, SALE));
  assert.ok(r.total >= 1 && r.items.every((p) => p.title.includes("ویلا")));
});

test("buildQuery پارامترها را حفظ و جایگزین می‌کند", () => {
  assert.equal(buildQuery({ a: "1", page: "2" }, { page: "3" }), "?a=1&page=3");
  assert.equal(buildQuery({ a: "1", page: "2" }, { page: undefined }), "?a=1");
  assert.equal(buildQuery({}, {}), "");
});

test("یکپارچگی داده‌ی نمایشی: شناسه‌ی مشاور معتبر و قیمت‌ها منطبق با نوع معامله", () => {
  const ids = new Set(DEMO_AGENTS.map((a) => a.id));
  for (const p of DEMO_PROPERTIES) {
    assert.ok(ids.has(p.agentId), p.id);
    if (p.transaction === "SALE") assert.ok(p.price && !p.monthlyRent, p.id);
    if (p.transaction === "RENT") assert.ok(p.deposit && p.monthlyRent, p.id);
    if (p.transaction === "FULL_DEPOSIT") assert.ok(p.deposit && !p.monthlyRent, p.id);
  }
  assert.equal(new Set(DEMO_PROPERTIES.map((p) => p.id)).size, DEMO_PROPERTIES.length);
});
