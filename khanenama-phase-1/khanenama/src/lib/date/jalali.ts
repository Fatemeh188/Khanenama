/**
 * تقویم جلالی (شمسی) — الگوریتم استاندارد جلالی (مبتنی بر جدول سال‌های کبیسه‌ی ۳۳ ساله).
 * قانون پروژه: تاریخ‌ها به صورت UTC ذخیره می‌شوند و فقط هنگام نمایش به جلالی (منطقه‌ی زمانی تهران) تبدیل می‌شوند.
 */
import { toPersianDigits } from "../format/digits";

export const JALALI_MONTHS = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
] as const;

/** شنبه تا جمعه (ایندکس 0 = شنبه) */
export const JALALI_WEEKDAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"] as const;

export const TEHRAN_TZ = "Asia/Tehran";

export interface JalaliDate { year: number; month: number; day: number }
export interface GregorianDate { year: number; month: number; day: number }

const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
const div = (a: number, b: number) => Math.trunc(a / b);
const mod = (a: number, b: number) => a - Math.floor(a / b) * b;

function jalCal(jy: number) {
  const last = BREAKS[BREAKS.length - 1] as number;
  let jp = BREAKS[0] as number;
  if (jy < jp || jy >= last) throw new RangeError(`سال جلالی خارج از محدوده: ${jy}`);
  let leapJ = -14;
  let jump = 0;
  for (let i = 1; i < BREAKS.length; i++) {
    const jm = BREAKS[i] as number;
    jump = jm - jp;
    if (jy < jm) break;
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const gy = jy + 621;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number): number {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number): GregorianDate {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const day = div(mod(i, 153), 5) + 1;
  const month = mod(div(i, 153), 12) + 1;
  const year = div(j, 1461) - 100100 + div(8 - month, 6);
  return { year, month, day };
}

function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): JalaliDate {
  const gy = d2g(jdn).year;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) return { year: jy, month: 1 + div(k, 31), day: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { year: jy, month: 7 + div(k, 30), day: mod(k, 30) + 1 };
}

export function gregorianToJalali(year: number, month: number, day: number): JalaliDate {
  return d2j(g2d(year, month, day));
}

export function jalaliToGregorian(year: number, month: number, day: number): GregorianDate {
  return d2g(j2d(year, month, day));
}

export function isJalaliLeapYear(year: number): boolean {
  return jalCal(year).leap === 0;
}

export function jalaliMonthLength(year: number, month: number): number {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return isJalaliLeapYear(year) ? 30 : 29;
}

export function isValidJalaliDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < -61 || year >= 3177 || month < 1 || month > 12 || day < 1) return false;
  return day <= jalaliMonthLength(year, month);
}

/** اجزای تقویمی یک لحظه‌ی UTC در یک منطقه‌ی زمانی (پیش‌فرض: تهران). */
function zonedParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", weekday: "short",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  const weekdayShort = get("weekday"); // Sat, Sun, ...
  const order = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
  return {
    year: Number(get("year")), month: Number(get("month")), day: Number(get("day")),
    hour: Number(get("hour")), minute: Number(get("minute")),
    weekday: Math.max(0, order.indexOf(weekdayShort)),
  };
}

/** لحظه‌ی UTC → تاریخ جلالی در منطقه‌ی زمانی داده‌شده. */
export function toJalali(date: Date, timeZone: string = TEHRAN_TZ): JalaliDate {
  const p = zonedParts(date, timeZone);
  return gregorianToJalali(p.year, p.month, p.day);
}

export interface JalaliFormatOptions {
  /** «۱۳ آبان ۱۴۰۵» (long) · «۱۴۰۵/۰۸/۱۳» (numeric) · «پنجشنبه ۱۳ آبان» (weekday) */
  style?: "long" | "numeric" | "weekday";
  time?: boolean;
  timeZone?: string;
}

/** تبدیل تاریخ به رشته‌ی جلالی با ارقام فارسی. */
export function formatJalali(date: Date, opts: JalaliFormatOptions = {}): string {
  const { style = "long", time = false, timeZone = TEHRAN_TZ } = opts;
  const p = zonedParts(date, timeZone);
  const j = gregorianToJalali(p.year, p.month, p.day);
  const pad = (n: number) => String(n).padStart(2, "0");
  let text: string;
  if (style === "numeric") text = `${j.year}/${pad(j.month)}/${pad(j.day)}`;
  else if (style === "weekday") text = `${JALALI_WEEKDAYS[p.weekday]} ${j.day} ${JALALI_MONTHS[j.month - 1]}`;
  else text = `${j.day} ${JALALI_MONTHS[j.month - 1]} ${j.year}`;
  if (time) text += ` – ${pad(p.hour)}:${pad(p.minute)}`;
  return toPersianDigits(text);
}

/** روز هفته‌ی یک تاریخ جلالی (۰ = شنبه). */
export function jalaliWeekday(year: number, month: number, day: number): number {
  return mod(j2d(year, month, day) + 2, 7); // JDN → شنبه=۰ (JDN 0 = دوشنبه)
}

/** ساخت لحظه‌ی UTC از تاریخ جلالی و ساعت (به وقت تهران، بدون DST — ایران از ۱۴۰۱ ساعت تابستانی ندارد). */
export function jalaliToDate(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  const g = jalaliToGregorian(year, month, day);
  const TEHRAN_OFFSET_MIN = 210; // +03:30
  return new Date(Date.UTC(g.year, g.month - 1, g.day, hour, minute) - TEHRAN_OFFSET_MIN * 60_000);
}
