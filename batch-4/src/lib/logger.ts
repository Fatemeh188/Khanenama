/**
 * لاگ ساختاریافته (JSON) برای Vercel Logs. داده‌ی حساس پیش از چاپ حذف می‌شود.
 * هدف: عیب‌یابی بدون نشت شماره موبایل، توکن، کد ورود یا رمز.
 */
const SENSITIVE_KEY = /phone|mobile|token|code|secret|password|authorization|cookie|key|otp|hash/i;
const PHONE_LIKE = /(?:\+?98|0)?9\d{9}/g;
const LONG_DIGITS = /\d{6,}/g;

export function scrubText(s: string): string {
  return s.replace(PHONE_LIKE, "[phone]").replace(LONG_DIGITS, "[num]");
}

export function redact(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[deep]";
  if (typeof value === "string") return scrubText(value).slice(0, 300);
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => redact(v, depth + 1));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = SENSITIVE_KEY.test(k) ? "[redacted]" : redact(v, depth + 1);
    return out;
  }
  return value;
}

export function formatError(scope: string, e: unknown, ctx?: Record<string, unknown>, now = new Date()): string {
  const err = e instanceof Error ? e : null;
  return JSON.stringify({
    level: "error",
    t: now.toISOString(),
    scope,
    name: err?.name ?? typeof e,
    message: scrubText(err?.message ?? "unknown"),
    stack: err?.stack ? scrubText(err.stack.split("\n").slice(0, 6).join("\n")) : undefined,
    ctx: ctx ? redact(ctx) : undefined,
  });
}

export function logError(scope: string, e: unknown, ctx?: Record<string, unknown>) {
  console.error(formatError(scope, e, ctx));
}
