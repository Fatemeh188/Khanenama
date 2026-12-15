import { createHash } from "node:crypto";
import { HttpError } from "./http";

export interface RateLimitResult { allowed: boolean; retryAfterSec: number }
export interface RateLimiter { hit(key: string, limit: number, windowSec: number): Promise<RateLimitResult> }

/** پنجره‌ی ثابت درون‌حافظه (پشتیبان؛ در Serverless هر نمونه جدا می‌شمارد) */
export class MemoryRateLimiter implements RateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>();
  constructor(private readonly now: () => number = Date.now) {}
  async hit(key: string, limit: number, windowSec: number): Promise<RateLimitResult> {
    const t = this.now();
    if (this.hits.size > 5000) for (const [k, v] of this.hits) if (v.resetAt <= t) this.hits.delete(k);
    const cur = this.hits.get(key);
    if (!cur || cur.resetAt <= t) { this.hits.set(key, { count: 1, resetAt: t + windowSec * 1000 }); return { allowed: true, retryAfterSec: 0 }; }
    cur.count += 1;
    return { allowed: cur.count <= limit, retryAfterSec: Math.max(1, Math.ceil((cur.resetAt - t) / 1000)) };
  }
}

type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

/**
 * Upstash Redis از طریق REST (بدون SDK): INCR + EXPIRE NX + TTL در یک pipeline.
 * اگر Upstash در دسترس نبود، به پشتیبان درون‌حافظه برمی‌گردد (سرویس از کار نمی‌افتد و باز هم محدود می‌ماند).
 */
export class UpstashRateLimiter implements RateLimiter {
  private warned = false;
  constructor(private readonly url: string, private readonly token: string, private readonly fallback: RateLimiter = new MemoryRateLimiter(), private readonly fetchFn: FetchFn = fetch) {}

  async hit(key: string, limit: number, windowSec: number): Promise<RateLimitResult> {
    try {
      const res = await this.fetchFn(`${this.url.replace(/\/+$/, "")}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
        body: JSON.stringify([["INCR", key], ["EXPIRE", key, String(windowSec), "NX"], ["TTL", key]]),
        signal: AbortSignal.timeout(1500),
      });
      if (!res.ok) throw new Error(`upstash ${res.status}`);
      const data = (await res.json()) as Array<{ result?: number; error?: string }>;
      const count = data[0]?.result;
      const ttl = data[2]?.result;
      if (typeof count !== "number" || data[0]?.error) throw new Error("upstash bad response");
      return { allowed: count <= limit, retryAfterSec: typeof ttl === "number" && ttl > 0 ? ttl : windowSec };
    } catch (e) {
      if (!this.warned) { this.warned = true; console.warn("[rate-limit] Upstash در دسترس نیست؛ پشتیبان درون‌حافظه:", e instanceof Error ? e.message : "unknown"); }
      return this.fallback.hit(key, limit, windowSec);
    }
  }
}

const g = globalThis as unknown as { __khLimiter?: RateLimiter };
export function getRateLimiter(): RateLimiter {
  if (g.__khLimiter) return g.__khLimiter;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return (g.__khLimiter = url && token ? new UpstashRateLimiter(url, token) : new MemoryRateLimiter());
}

/** کلید: نام محدودیت + هش کوتاه IP (IP خام در Redis ذخیره نمی‌شود) */
export const rateKey = (name: string, ip: string) => `rl:${name}:${createHash("sha256").update(ip).digest("hex").slice(0, 16)}`;

/** در صورت عبور از حد، HttpError(429) پرتاب می‌کند */
export async function enforceRateLimit(ip: string, name: string, limit: number, windowSec: number, message = "تعداد درخواست‌ها زیاد است. کمی بعد تلاش کنید.", limiter: RateLimiter = getRateLimiter()): Promise<void> {
  const r = await limiter.hit(rateKey(name, ip), limit, windowSec);
  if (!r.allowed) throw new HttpError(429, message);
}
