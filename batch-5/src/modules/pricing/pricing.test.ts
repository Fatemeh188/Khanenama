import { test } from "node:test";
import assert from "node:assert/strict";
import { median, percentile, trimOutliers } from "./stats.ts";
import { evaluatePrice, MIN_COMPS } from "./evaluate.ts";
import { summarizeMarket } from "./market.ts";
import { parseEvaluationInput } from "./input.ts";
import type { PricedListing, EvaluationSubject } from "./types.ts";
import { jalaliToDate } from "../../lib/date/jalali.ts";

let n = 0;
const L = (o: Partial<PricedListing> & { unit?: number }): PricedListing => {
  const area = o.area ?? 100;
  return { id: `l${++n}`, transaction: "SALE", kind: "apartment", neighborhood: "نیاوران", district: 1, bedrooms: 2, age: 5, publishedAt: null, ...o, area, value: o.value ?? (o.unit ?? 100_000_000) * area };
};
const S = (o: Partial<EvaluationSubject> = {}): EvaluationSubject => ({ transaction: "SALE", kind: "apartment", neighborhood: "نیاوران", district: 1, area: 100, bedrooms: 2, age: 5, value: 10_000_000_000, ...o });

test("percentile/median/trimOutliers", () => {
  assert.equal(median([1, 3, 2]), 2);
  assert.equal(median([1, 2, 3, 4]), 2.5);
  assert.equal(percentile([10, 20, 30, 40, 50], 0.25), 20);
  assert.ok(Number.isNaN(median([])));
  const small = [1, 2, 3, 1000];
  assert.deepEqual(trimOutliers(small, (x) => x), small); // نمونه‌ی کوچک: حذف نمی‌کند
  const big = [10, 11, 12, 10, 11, 12, 10, 11, 500];
  assert.equal(trimOutliers(big, (x) => x).includes(500), false);
});

test("داده‌ی ناکافی: حکم نمی‌دهد", () => {
  const r = evaluatePrice(S(), [L({}), L({})]);
  assert.equal(r.status, "insufficient");
  assert.equal(MIN_COMPS, 3);
  assert.equal(evaluatePrice(S({ value: 0 }), []).status, "insufficient");
});

test("قیمت نزدیک به میانه: در محدوده؛ هم‌محله و محاسبه‌ی بازه برای متراژ", () => {
  const comps = [90, 95, 100, 105, 110].map((u) => L({ unit: u * 1_000_000 }));
  const r = evaluatePrice(S({ value: 10_000_000_000 }), comps);
  assert.equal(r.status, "ok");
  if (r.status !== "ok") return;
  assert.equal(r.verdict, "WITHIN");
  assert.equal(r.tier, "NEIGHBORHOOD");
  assert.equal(r.medianUnit, 100_000_000);
  assert.equal(r.fairLow, 9_500_000_000);
  assert.equal(r.fairHigh, 10_500_000_000);
  assert.equal(r.diffPercent, 0);
  assert.equal(r.confidence, "MEDIUM");
  assert.equal(r.compCount, 5);
});

test("خیلی گران یا ارزان → ABOVE/BELOW و هشدار اختلاف زیاد", () => {
  const comps = [90, 95, 100, 105, 110].map((u) => L({ unit: u * 1_000_000 }));
  const hi = evaluatePrice(S({ value: 16_000_000_000 }), comps);
  const lo = evaluatePrice(S({ value: 6_000_000_000 }), comps);
  assert.ok(hi.status === "ok" && hi.verdict === "ABOVE" && hi.diffPercent === 60 && hi.warnings.some((w) => w.includes("اختلاف بسیار زیاد")));
  assert.ok(lo.status === "ok" && lo.verdict === "BELOW" && lo.diffPercent === -40);
});

test("فیلتر مشابه: نوع معامله، نوع ملک، متراژ ±۳۰٪ و حذف خود آگهی", () => {
  const good = [90, 95, 100].map((u) => L({ unit: u * 1_000_000 }));
  const noise = [
    L({ transaction: "RENT", unit: 1 }), L({ kind: "villa", unit: 1 }), L({ area: 200, unit: 1 }), L({ area: 60, unit: 1 }),
  ];
  const r = evaluatePrice(S(), [...good, ...noise]);
  assert.ok(r.status === "ok" && r.compCount === 3 && r.medianUnit === 95_000_000);
  const self = L({ unit: 95_000_000 });
  const r2 = evaluatePrice(S({ excludeId: self.id }), [...good.slice(0, 2), self]);
  assert.equal(r2.status, "insufficient");
});

test("گسترش مقایسه: هم‌منطقه سپس کل شهر؛ اطمینان کاهش و هشدار", () => {
  const district = [90, 95, 100, 105].map((u) => L({ unit: u * 1e6, neighborhood: "تجریش", district: 1 }));
  const r = evaluatePrice(S(), district);
  assert.ok(r.status === "ok" && r.tier === "DISTRICT" && r.confidence === "LOW" && r.warnings[0]!.includes("هم‌منطقه"));
  const city = [90, 95, 100].map((u) => L({ unit: u * 1e6, neighborhood: "جنت‌آباد", district: 5 }));
  const r2 = evaluatePrice(S(), city);
  assert.ok(r2.status === "ok" && r2.tier === "CITY" && r2.confidence === "LOW");
});

test("اعتماد بالا فقط با ≥۱۲ نمونه‌ی هم‌محله؛ پرت‌ها حذف و گزارش می‌شوند", () => {
  const comps = Array.from({ length: 12 }, (_, i) => L({ unit: (95 + (i % 5)) * 1e6 }));
  comps.push(L({ unit: 900 * 1e6 }));
  const r = evaluatePrice(S(), comps);
  assert.ok(r.status === "ok");
  if (r.status !== "ok") return;
  assert.equal(r.compCount, 12);
  assert.equal(r.confidence, "HIGH");
  assert.ok(r.warnings.some((w) => w.includes("پرت")));
  assert.ok(r.nearest.length <= 5);
});

test("اجاره: بر اساس اجاره‌ی ماهانه‌ی هر متر مقایسه می‌شود", () => {
  const comps = [250_000, 260_000, 270_000].map((u) => L({ transaction: "RENT", unit: u }));
  const r = evaluatePrice(S({ transaction: "RENT", value: 26_000_000 }), comps);
  assert.ok(r.status === "ok" && r.verdict === "WITHIN" && r.medianUnit === 260_000);
});

test("ورودی بررسی قیمت: ارقام فارسی، میلیون تومان، اعتبارسنجی", () => {
  const ok = parseEvaluationInput({ transaction: "SALE", kind: "apartment", neighborhood: "نیاوران", area: "۱۰۰", bedrooms: "۲", age: "۵", value: "۱۰٬۰۰۰" });
  assert.ok(ok.ok && ok.value.value === 10_000_000_000 && ok.value.district === 1);
  const bad = parseEvaluationInput({ transaction: "x", kind: "y", neighborhood: "نامعلوم", area: "-1", bedrooms: "", age: "500", value: "abc" });
  assert.ok(!bad.ok);
  if (!bad.ok) for (const k of ["transaction", "kind", "neighborhood", "area", "bedrooms", "age", "value"]) assert.ok(bad.errors[k], k);
  const tiny = parseEvaluationInput({ transaction: "SALE", kind: "apartment", neighborhood: "نیاوران", area: 100, bedrooms: 2, age: 5, value: 1 });
  assert.ok(!tiny.ok && tiny.errors.value);
  const dec = parseEvaluationInput({ transaction: "RENT", kind: "apartment", neighborhood: "نیاوران", area: 80, bedrooms: 2, age: 5, value: "12.5" });
  assert.ok(dec.ok && dec.value.value === 12_500_000);
});

test("تحلیل بازار: گروه‌های کم‌داده نمایش داده نمی‌شوند؛ سری ماهانه و رشد", () => {
  const now = jalaliToDate(1405, 8, 14, 12);
  const at = (m: number, d = 10) => jalaliToDate(1405, m, d, 12);
  const mk = (m: number, unit: number, nb = "نیاوران", district = 1) => L({ unit, publishedAt: at(m), neighborhood: nb, district });
  const list = [
    ...[100, 102, 104].map((u) => mk(5, u * 1e6)),   // مرداد
    ...[110, 112, 114].map((u) => mk(7, u * 1e6)),   // مهر
    ...[120, 122, 124].map((u) => mk(8, u * 1e6)),   // آبان
    mk(8, 50e6, "جنت‌آباد", 5),                      // فقط ۱ آگهی ⇒ مخفی
    L({ transaction: "RENT", publishedAt: at(8) }),  // اجاره شمرده نمی‌شود
  ];
  const m = summarizeMarket(list, now, 6);
  assert.equal(m.saleCount, 10);
  assert.deepEqual(m.series.map((p) => p.label), ["مرداد", "مهر", "آبان"]);
  assert.deepEqual(m.series.map((p) => p.value), [102e6, 112e6, 121e6]);
  const jan = m.neighborhoods.find((x) => x.name === "جنت‌آباد")!;
  assert.equal(jan.count, 1);
  assert.equal(jan.medianPpm2, null);
  assert.equal(m.neighborhoods[0]!.name, "نیاوران");
  assert.equal(m.growthPercent, null); // هر نیمه ≥۵ آگهی ندارد
  // داده‌ی کافی: رشد
  const big = [...Array(6)].map((_, i) => mk(4, (100 + i) * 1e6)).concat([...Array(6)].map((_, i) => mk(8, (130 + i) * 1e6)));
  const g = summarizeMarket(big, now, 6);
  assert.ok(g.growthPercent !== null && g.growthPercent > 20 && g.growthPercent < 40);
  assert.equal(g.districts[0]!.district, 1);
});

test("تحلیل بازار: بدون تاریخ (داده‌ی نمایشی) سری نمی‌سازد", () => {
  const m = summarizeMarket([1, 2, 3, 4].map(() => L({})), new Date(), 12);
  assert.equal(m.series.length, 0);
  assert.equal(m.cityMedianPpm2, 100_000_000);
});

import { EvaluationService, MAX_SAVED_PER_USER } from "./service.ts";
import { InMemoryEvaluationStore } from "./evaluation-store.ts";
import { PropertyError } from "../property/types.ts";
import { AppointmentError } from "../appointment/types.ts";
import type { User } from "../auth/types.ts";

const U = (id: string): User => ({ id, phone: "+989120000000", name: null, status: "ACTIVE", roles: ["USER"], createdAt: new Date(0) });
const comps = [90, 95, 100, 105, 110].map((u) => L({ unit: u * 1e6 }));
const form = { transaction: "SALE", kind: "apartment", neighborhood: "نیاوران", area: "100", bedrooms: "2", age: "5", value: "10000" };

test("ذخیره‌ی بررسی: نتیجه روی سرور محاسبه می‌شود؛ ورود لازم؛ ورودی نامعتبر رد می‌شود", async () => {
  const svc = new EvaluationService({ store: new InMemoryEvaluationStore(), loadListings: async () => comps });
  await assert.rejects(svc.save(null, form), (e: unknown) => e instanceof AppointmentError && e.code === "UNAUTHENTICATED");
  await assert.rejects(svc.save(U("a"), { ...form, area: "x" }), (e: unknown) => e instanceof PropertyError && e.code === "VALIDATION" && !!e.fields?.area);
  // نتیجه‌ی جعلی کلاینت نادیده گرفته می‌شود
  const saved = await svc.save(U("a"), { ...form, result: { status: "ok", verdict: "BELOW" } });
  assert.ok(saved.result.status === "ok" && saved.result.verdict === "WITHIN");
  assert.equal((await svc.list(U("a"))).length, 1);
  assert.equal((await svc.list(U("b"))).length, 0);
});

test("حذف فقط برای صاحب؛ سقف ذخیره", async () => {
  const svc = new EvaluationService({ store: new InMemoryEvaluationStore(), loadListings: async () => comps });
  const a = await svc.save(U("a"), form);
  await assert.rejects(svc.remove(U("b"), a.id), (e: unknown) => e instanceof PropertyError && e.code === "NOT_FOUND");
  await svc.remove(U("a"), a.id);
  for (let i = 0; i < MAX_SAVED_PER_USER; i++) await svc.save(U("a"), form);
  await assert.rejects(svc.save(U("a"), form), (e: unknown) => e instanceof PropertyError && e.code === "LIMIT");
});

test("toPriced: مقدار بر اساس نوع معامله؛ آگهی بدون مبلغ حذف؛ زمان فقط برای آگهی واقعی", async () => {
  const { toPriced } = await import("./priced.ts");
  const base = { id: "x", kind: "apartment", city: "تهران", neighborhood: "نیاوران", district: 1, area: 80, bedrooms: 2, floor: 1, totalFloors: 3, age: 2, amenities: [], images: [], featured: false, rating: 0, reviewCount: 0, agentId: "", description: "", publishedOrder: 1_700_000_000_000, title: "t" } as const;
  const sale = toPriced({ ...base, transaction: "SALE", price: 8e9, live: true } as never)!;
  assert.equal(sale.value, 8e9);
  assert.equal(sale.publishedAt?.getTime(), 1_700_000_000_000);
  assert.equal(toPriced({ ...base, transaction: "RENT", monthlyRent: 2e7, deposit: 3e8 } as never)!.value, 2e7);
  assert.equal(toPriced({ ...base, transaction: "FULL_DEPOSIT", deposit: 3e8 } as never)!.value, 3e8);
  assert.equal(toPriced({ ...base, transaction: "RENT", deposit: 3e8 } as never), null);
  assert.equal(toPriced({ ...base, transaction: "SALE", price: 8e9 } as never)!.publishedAt, null); // نمایشی
});

import { parseListingRef } from "./input.ts";
test("parseListingRef: فقط آگهی خانه‌نما؛ بدون درخواست شبکه؛ دامنه‌ی دیگر رد", () => {
  const host = "khanenama.example";
  assert.deepEqual(parseListingRef("clx12345abc", host), { ok: true, id: "clx12345abc" });
  assert.deepEqual(parseListingRef("https://khanenama.example/properties/abc123?x=1", host), { ok: true, id: "abc123" });
  assert.deepEqual(parseListingRef("/properties/abc123", host), { ok: true, id: "abc123" });
  assert.equal(parseListingRef("https://evil.example/properties/abc123", host).ok, false);
  assert.equal(parseListingRef("http://169.254.169.254/latest/meta-data", host).ok, false);
  assert.equal(parseListingRef("https://khanenama.example/properties/abc/edit", host).ok, false);
  assert.equal(parseListingRef("", host).ok, false);
  assert.equal(parseListingRef("javascript:alert(1)", host).ok, false);
});
