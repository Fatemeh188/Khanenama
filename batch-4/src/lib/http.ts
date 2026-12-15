/** ابزارهای کوچک و خالص برای Route Handlerها (قابل تست بدون Next). */

export class HttpError extends Error {
  constructor(public readonly status: number, message: string, public readonly extra?: Record<string, unknown>) {
    super(message);
  }
}

/**
 * دفاع CSRF برای درخواست‌های تغییردهنده: هدر Origin (یا Referer) باید هم‌مبدأ با Host باشد.
 * در کنار SameSite=Lax کوکی، حمله‌ی cross-site را مسدود می‌کند.
 */
export function assertSameOrigin(req: Request): void {
  const host = req.headers.get("host");
  const origin = req.headers.get("origin") ?? req.headers.get("referer");
  if (!host || !origin) throw new HttpError(403, "درخواست نامعتبر است.");
  let originHost: string;
  try { originHost = new URL(origin).host; } catch { throw new HttpError(403, "درخواست نامعتبر است."); }
  if (originHost !== host) throw new HttpError(403, "درخواست نامعتبر است.");
}

/** بدنه‌ی JSON با سقف اندازه (پیش‌فرض ۲ کیلوبایت) و بررسی شکل شیء. */
export async function readJson(req: Request, maxBytes = 2048): Promise<Record<string, unknown>> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) throw new HttpError(413, "حجم درخواست زیاد است.");
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, "حجم درخواست زیاد است.");
  let data: unknown;
  try { data = JSON.parse(text); } catch { throw new HttpError(400, "قالب درخواست نامعتبر است."); }
  if (typeof data !== "object" || data === null || Array.isArray(data)) throw new HttpError(400, "قالب درخواست نامعتبر است.");
  return data as Record<string, unknown>;
}

export function str(v: unknown, max = 200): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

/** IP کلاینت از هدر پروکسی (Vercel هدر x-forwarded-for را می‌سازد). */
export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  return (xff?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown").slice(0, 64);
}

/**
 * محدودکننده‌ی نرخ پنجره‌ی ثابت، درون‌حافظه.
 * فقط «بهترین تلاش» است (در Serverless هر نمونه حافظه‌ی جدا دارد)؛ در فاز ۶ با Upstash Redis جایگزین می‌شود.
 * محدودیت اصلی OTP روی هر شماره در دیتابیس (AuthService) اعمال می‌شود.
 */
export class FixedWindowLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>();
  constructor(private readonly limit: number, private readonly windowMs: number, private readonly now: () => number = Date.now) {}
  /** true = مجاز */
  check(key: string): boolean {
    const t = this.now();
    if (this.hits.size > 5000) for (const [k, v] of this.hits) if (v.resetAt <= t) this.hits.delete(k);
    const cur = this.hits.get(key);
    if (!cur || cur.resetAt <= t) { this.hits.set(key, { count: 1, resetAt: t + this.windowMs }); return true; }
    cur.count += 1;
    return cur.count <= this.limit;
  }
}
