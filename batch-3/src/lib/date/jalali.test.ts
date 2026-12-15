import { test } from "node:test";
import assert from "node:assert/strict";
import {
  gregorianToJalali, jalaliToGregorian, isJalaliLeapYear, jalaliMonthLength, isValidJalaliDate,
  formatJalali, jalaliWeekday, jalaliToDate, toJalali,
} from "./jalali.ts";

test("نوروز: ۱ فروردین ۱۴۰۳ = ۲۰ مارس ۲۰۲۴", () => {
  assert.deepEqual(gregorianToJalali(2024, 3, 20), { year: 1403, month: 1, day: 1 });
  assert.deepEqual(jalaliToGregorian(1403, 1, 1), { year: 2024, month: 3, day: 20 });
});

test("امروز پروژه: ۲۰۲۶-۱۱-۰۴ = ۱۳ آبان ۱۴۰۵", () => {
  assert.deepEqual(gregorianToJalali(2026, 11, 4), { year: 1405, month: 8, day: 13 });
  assert.deepEqual(jalaliToGregorian(1405, 8, 13), { year: 2026, month: 11, day: 4 });
});

test("رفت‌وبرگشت برای بازه‌ی بزرگ", () => {
  for (let y = 1380; y <= 1420; y++) {
    for (let m = 1; m <= 12; m++) {
      const len = jalaliMonthLength(y, m);
      for (const d of [1, 15, len]) {
        const g = jalaliToGregorian(y, m, d);
        assert.deepEqual(gregorianToJalali(g.year, g.month, g.day), { year: y, month: m, day: d });
      }
    }
  }
});

test("سال کبیسه و طول ماه", () => {
  assert.equal(isJalaliLeapYear(1403), true);
  assert.equal(isJalaliLeapYear(1404), false);
  assert.equal(jalaliMonthLength(1403, 12), 30);
  assert.equal(jalaliMonthLength(1404, 12), 29);
  assert.equal(jalaliMonthLength(1405, 1), 31);
  assert.equal(jalaliMonthLength(1405, 7), 30);
});

test("اعتبارسنجی تاریخ", () => {
  assert.equal(isValidJalaliDate(1405, 12, 30), false);
  assert.equal(isValidJalaliDate(1403, 12, 30), true);
  assert.equal(isValidJalaliDate(1405, 13, 1), false);
  assert.equal(isValidJalaliDate(1405, 6, 31), true);
  assert.equal(isValidJalaliDate(1405, 7, 31), false);
});

test("روز هفته: ۱۳ آبان ۱۴۰۵ = چهارشنبه", () => {
  // ۲۰۲۶-۱۱-۰۴ چهارشنبه است → ایندکس ۴ (شنبه=۰)
  assert.equal(jalaliWeekday(1405, 8, 13), 4);
});

test("formatJalali با منطقه‌ی زمانی تهران", () => {
  const d = new Date("2026-11-04T12:00:00Z"); // ۱۵:۳۰ تهران
  assert.equal(formatJalali(d), "۱۳ آبان ۱۴۰۵");
  assert.equal(formatJalali(d, { style: "numeric" }), "۱۴۰۵/۰۸/۱۳");
  assert.equal(formatJalali(d, { style: "weekday" }), "چهارشنبه ۱۳ آبان");
  assert.equal(formatJalali(d, { time: true }), "۱۳ آبان ۱۴۰۵ – ۱۵:۳۰");
});

test("عبور از نیمه‌شب تهران", () => {
  // ۲۰:۳۰ UTC = ۰۰:۰۰ تهران روز بعد
  const d = new Date("2026-11-04T20:30:00Z");
  assert.deepEqual(toJalali(d), { year: 1405, month: 8, day: 14 });
});

test("jalaliToDate → UTC", () => {
  const d = jalaliToDate(1405, 8, 13, 15, 30);
  assert.equal(d.toISOString(), "2026-11-04T12:00:00.000Z");
});
