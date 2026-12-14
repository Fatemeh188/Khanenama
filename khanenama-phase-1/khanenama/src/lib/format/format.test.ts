import { test } from "node:test";
import assert from "node:assert/strict";
import { toPersianDigits, toEnglishDigits } from "./digits.ts";
import { formatNumber, formatToman, formatTomanShort, formatArea, formatRating, formatPercent } from "./number.ts";
import { normalizeIranMobile, formatIranMobile, maskIranMobile } from "./phone.ts";

test("toPersianDigits: ارقام و ممیز", () => {
  assert.equal(toPersianDigits(123456), "۱۲۳۴۵۶");
  assert.equal(toPersianDigits("4.8"), "۴٫۸");
  assert.equal(toPersianDigits(2026), "۲۰۲۶");
  assert.equal(toPersianDigits("abc 12"), "abc ۱۲");
  assert.equal(toPersianDigits("٣٤"), "۳۴"); // عربی → فارسی
});

test("toEnglishDigits: ورودی کاربر", () => {
  assert.equal(toEnglishDigits("۱۲۳٬۴۵۶"), "123456");
  assert.equal(toEnglishDigits("۴٫۸"), "4.8");
  assert.equal(toEnglishDigits("۰۹۱۲"), "0912");
});

test("formatNumber: هزارگان و اعشار", () => {
  assert.equal(formatNumber(1234567), "۱٬۲۳۴٬۵۶۷");
  assert.equal(formatNumber(4.8), "۴٫۸");
  assert.equal(formatNumber(0), "۰");
  assert.equal(formatNumber(-1500), "−۱٬۵۰۰");
  assert.equal(formatNumber(8_500_000_000n), "۸٬۵۰۰٬۰۰۰٬۰۰۰");
  assert.equal(formatNumber(NaN), "—");
});

test("formatToman و formatTomanShort مطابق طراحی", () => {
  assert.equal(formatToman(8_500_000_000), "۸٬۵۰۰٬۰۰۰٬۰۰۰ تومان");
  assert.equal(formatTomanShort(14_000_000_000), "۱۴ میلیارد تومان");
  assert.equal(formatTomanShort(25_000_000), "۲۵ میلیون تومان");
  assert.equal(formatTomanShort(60_000_000, "/ماه"), "۶۰ میلیون تومان/ماه");
  assert.equal(formatTomanShort(800_000_000), "۸۰۰ میلیون تومان");
  assert.equal(formatTomanShort(1_500_000_000), "۱٫۵ میلیارد تومان");
});

test("متراژ، امتیاز، درصد", () => {
  assert.equal(formatArea(140), "۱۴۰ متر");
  assert.equal(formatRating(4.8), "۴٫۸");
  assert.equal(formatPercent(9), "۹٪");
});

test("normalizeIranMobile", () => {
  for (const v of ["09123456789", "۰۹۱۲۳۴۵۶۷۸۹", "9123456789", "+989123456789", "00989123456789", "989123456789", "0912 345 6789"]) {
    assert.equal(normalizeIranMobile(v), "+989123456789", v);
  }
  for (const v of ["", "0812345678", "0912345", "02112345678", "abc", "091234567890"]) {
    assert.equal(normalizeIranMobile(v), null, v);
  }
});

test("formatIranMobile / maskIranMobile", () => {
  assert.equal(formatIranMobile("+989123456789"), "۰۹۱۲ ۳۴۵ ۶۷۸۹");
  assert.equal(maskIranMobile("+989123456789"), "۰۹۱۲ ••• ۶۷۸۹");
});
