import { test } from "node:test";
import assert from "node:assert/strict";
import { demoPriceSeries, RANGE_MONTHS, DEMO_CURRENT_PRICE_PER_M2, type MarketRange } from "./market.ts";

const NOW = new Date("2026-11-04T12:00:00Z"); // آبان ۱۴۰۵

test("طول سری برابر بازه و آخرین ماه = آبان", () => {
  for (const r of Object.keys(RANGE_MONTHS) as MarketRange[]) {
    const s = demoPriceSeries(r, NOW);
    assert.equal(s.length, RANGE_MONTHS[r]);
    assert.ok(s[s.length - 1]!.label.startsWith("آبان"));
  }
});

test("آخرین مقدار = قیمت فعلی و روند کلی صعودی", () => {
  const s = demoPriceSeries("1y", NOW);
  assert.equal(s[s.length - 1]!.value, DEMO_CURRENT_PRICE_PER_M2);
  assert.ok(s[s.length - 1]!.value > s[0]!.value);
});

test("برچسب ماه‌ها پشت سر هم و عبور از سال", () => {
  const s = demoPriceSeries("6m", NOW).map((p) => p.label);
  assert.deepEqual(s, ["خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان"]);
  const long = demoPriceSeries("3y", NOW).map((p) => p.label);
  assert.equal(long[0], "آذر ۱۴۰۲"); // ۳۶ ماه منتهی به آبان ۱۴۰۵
  const wrap = demoPriceSeries("1y", NOW).map((p) => p.label);
  assert.deepEqual(wrap.slice(0, 3), ["آذر", "دی", "بهمن"]); // عبور از سال
});
