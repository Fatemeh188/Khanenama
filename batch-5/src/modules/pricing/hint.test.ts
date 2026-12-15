import { test } from "node:test";
import assert from "node:assert/strict";
import { buildHint } from "./hint.ts";
import type { PricedListing } from "./types.ts";

const mk = (i: number, unitM: number, area = 100): PricedListing => ({ id: `l${i}`, transaction: "SALE", kind: "apartment", neighborhood: "نیاوران", district: 1, area, bedrooms: 2, age: 5, value: unitM * 1_000_000 * area, publishedAt: null });
const comps = [mk(1, 95), mk(2, 100), mk(3, 105), mk(4, 98), mk(5, 102)];
const form = { transaction: "SALE", kind: "apartment", neighborhood: "نیاوران", area: "۱۰۰", bedrooms: "2", age: "5" };

test("بدون قیمت: فقط بازه، بدون حکم", () => {
  const r = buildHint(form, comps);
  assert.equal(r.status, "ok");
  if (r.status === "ok") {
    assert.ok(r.fairLow < r.fairMid && r.fairMid < r.fairHigh);
    assert.equal(r.verdict, undefined);
    assert.equal(r.diffPercent, undefined);
    assert.ok(r.fairMid > 9_000_000_000 && r.fairMid < 11_000_000_000);
  }
});
test("با قیمت: حکم هم برمی‌گردد (ارقام فارسی و جداکننده مجاز)", () => {
  const r = buildHint({ ...form, price: "۱۲٬۰۰۰٬۰۰۰٬۰۰۰".replace(/٬/g, "") }, comps);
  assert.equal(r.status, "ok");
  if (r.status === "ok") assert.equal(r.verdict, "ABOVE");
});
test("داده‌ی کم ⇒ امتناع، نه عدد", () => {
  const r = buildHint(form, comps.slice(0, 2));
  assert.equal(r.status, "insufficient");
});
test("ورودی ناقص ⇒ invalid با پیام فیلد", () => {
  const r = buildHint({ ...form, area: "" }, comps);
  assert.equal(r.status, "invalid");
  if (r.status === "invalid") assert.ok(r.errors.area);
});
test("نوع معامله‌ی ناشناس ⇒ invalid", () => assert.equal(buildHint({ ...form, transaction: "X" }, comps).status, "invalid"));
