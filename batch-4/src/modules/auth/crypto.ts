import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

/** کد ۶ رقمی با تولیدکننده‌ی امن رمزنگاری (نه Math.random). */
export function generateOtpCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** هش HMAC-SHA256 کد، وابسته به شماره و راز سرور. بدون راز، هش را نمی‌توان آفلاین حدس زد. */
export function hashOtp(secret: string, phone: string, code: string): string {
  return createHmac("sha256", secret).update(`otp:${phone}:${code}`).digest("hex");
}

/** مقایسه‌ی زمان‌ثابت دو هش هگز */
export function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ba.length === bb.length && ba.length > 0 && timingSafeEqual(ba, bb);
}

/** توکن Session: ۳۲ بایت تصادفی (۲۵۶ بیت) به‌صورت base64url */
export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

/** فقط هش توکن در دیتابیس ذخیره می‌شود؛ نشت دیتابیس به‌تنهایی نشست‌ها را لو نمی‌دهد. */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
