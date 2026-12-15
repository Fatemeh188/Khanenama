const FA = "۰۱۲۳۴۵۶۷۸۹", AR = "٠١٢٣٤٥٦٧٨٩";

export function toLatinDigits(s: string): string {
  return s.replace(/[۰-۹]/g, (c) => String(FA.indexOf(c))).replace(/[٠-٩]/g, (c) => String(AR.indexOf(c)));
}

/**
 * جلوگیری از درج راه تماس/اسپم در پرسش‌وپاسخ عمومی: شماره‌ی تلفن (۸ رقم یا بیشتر، حتی با فاصله/خط‌تیره)،
 * لینک، ایمیل، آیدی پیام‌رسان. یک فیلتر سطحی است، جایگزین نظارت نیست.
 */
export function containsContactInfo(text: string): boolean {
  const t = toLatinDigits(text).toLowerCase();
  if (/[0-9](?:[\s\-_.,/\\|()+]*[0-9]){7,}/.test(t)) return true;
  if (/https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|ir|org|net|me|app)\b/.test(t)) return true;
  if (/[a-z0-9._-]+@[a-z0-9.-]+/.test(t) || /(?:^|\s)@[a-z0-9_]{3,}/.test(t)) return true;
  if (/t\.me|telegram|whatsapp|واتساپ|واتس‌اپ|تلگرام|اینستاگرام|instagram/.test(t)) return true;
  return false;
}
