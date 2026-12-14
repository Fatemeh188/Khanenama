/**
 * ابزار مرکزی ارقام فارسی.
 * قانون پروژه: داده‌ها همیشه با ارقام لاتین (ماشین‌خوان) ذخیره می‌شوند و فقط در لایه‌ی نمایش فارسی می‌شوند.
 */

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** هر رقم لاتین (و عربی) داخل متن را به رقم فارسی تبدیل می‌کند. */
export function toPersianDigits(input: string | number | bigint): string {
  return String(input)
    // ممیز: فقط نقطه‌ی بین دو رقم (قبل از تبدیل ارقام)
    .replace(/(?<=[0-9٠-٩])\.(?=[0-9٠-٩])/g, "٫")
    .replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)] as string)
    .replace(/[٠-٩]/g, (d) => FA_DIGITS[AR_DIGITS.indexOf(d)] as string);
}

/** ارقام فارسی/عربی داخل ورودی کاربر را به لاتین برمی‌گرداند (برای اعتبارسنجی و ذخیره). */
export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/٫/g, ".")
    .replace(/[٬،,]/g, "");
}
