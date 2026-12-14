import { toEnglishDigits, toPersianDigits } from "./digits";

/**
 * نرمال‌سازی موبایل ایران به فرمت E.164 (+98912xxxxxxx).
 * ورودی‌های مجاز: 09123456789 · ۰۹۱۲۳۴۵۶۷۸۹ · 9123456789 · +989123456789 · 00989123456789 · 989123456789
 * اگر معتبر نباشد null برمی‌گرداند.
 */
export function normalizeIranMobile(input: string): string | null {
  let s = toEnglishDigits(input).replace(/[\s\-()]/g, "");
  if (s.startsWith("+98")) s = s.slice(3);
  else if (s.startsWith("0098")) s = s.slice(4);
  else if (s.startsWith("98") && s.length === 12) s = s.slice(2);
  else if (s.startsWith("0")) s = s.slice(1);
  return /^9\d{9}$/.test(s) ? `+98${s}` : null;
}

/** +989123456789 → ۰۹۱۲ ۳۴۵ ۶۷۸۹ */
export function formatIranMobile(e164: string): string {
  const m = /^\+98(9\d{2})(\d{3})(\d{4})$/.exec(e164);
  if (!m) return toPersianDigits(e164);
  return toPersianDigits(`0${m[1]} ${m[2]} ${m[3]}`);
}

/** نمایش مخفی‌شده برای نمایش عمومی: ۰۹۱۲ ••• ۶۷۸۹ */
export function maskIranMobile(e164: string): string {
  const m = /^\+98(9\d{2})(\d{3})(\d{4})$/.exec(e164);
  if (!m) return "—";
  return toPersianDigits(`0${m[1]} ••• ${m[3]}`);
}
