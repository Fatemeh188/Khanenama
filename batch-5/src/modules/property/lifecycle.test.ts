import { test } from "node:test";
import assert from "node:assert/strict";
import { LISTING_TTL_DAYS, canRenewPublished, daysLeft, expiresAt, isExpired, shouldWarn } from "./lifecycle.ts";

const D = 86_400_000;
const pub = new Date("2026-01-01T06:00:00Z");

test("انقضا ۶۰ روز پس از انتشار", () => {
  assert.equal(expiresAt(pub).getTime() - pub.getTime(), LISTING_TTL_DAYS * D);
  assert.equal(daysLeft(pub, pub), 60);
  assert.equal(daysLeft(pub, new Date(pub.getTime() + 59.5 * D)), 1);
  assert.equal(isExpired(pub, new Date(pub.getTime() + 60 * D)), true);
  assert.equal(isExpired(pub, new Date(pub.getTime() + 60 * D - 1)), false);
});
test("تمدید فقط در ۱۴ روز آخر و پیش از انقضا", () => {
  const at = (d: number) => new Date(pub.getTime() + d * D);
  assert.equal(canRenewPublished(pub, at(10)), false);
  assert.equal(canRenewPublished(pub, at(46)), true);   // ۱۴ روز مانده
  assert.equal(canRenewPublished(pub, at(45.9)), false); // ۱۴.۱ → ۱۵ روز مانده
  assert.equal(canRenewPublished(pub, at(59)), true);
  assert.equal(canRenewPublished(pub, at(60)), false);   // منقضی
});
test("هشدار فقط روز ۷ و ۱", () => {
  assert.deepEqual([60, 14, 8, 7, 6, 2, 1, 0].filter(shouldWarn), [7, 1]);
});
test("اجرای روزانه‌ی کران هر مقدار را دقیقاً یک‌بار می‌بیند", () => {
  const seen: number[] = [];
  for (let day = 50; day <= 61; day++) seen.push(daysLeft(pub, new Date(pub.getTime() + day * D + 5 * 3600_000)));
  assert.equal(seen.filter((x) => x === 7).length, 1);
  assert.equal(seen.filter((x) => x === 1).length, 1);
});
