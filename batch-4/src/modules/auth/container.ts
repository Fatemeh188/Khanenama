import { AuthService } from "./service";
import { InMemoryAuthStore } from "./memory-store";
import { MockSmsProvider } from "./mock-sms";
import { KavenegarSmsProvider } from "./kavenegar-sms";
import type { AuthStore, SmsProvider } from "./types";

/**
 * ترکیب وابستگی‌ها بر اساس متغیرهای محیطی (فقط سمت سرور).
 *  - DATABASE_URL موجود → PrismaAuthStore (Postgres)
 *  - نبود DATABASE_URL → InMemoryAuthStore، فقط در توسعه (در production خطا می‌دهد)
 *  - SMS: با KAVENEGAR_API_KEY پیامک واقعی (و هرگز نمایش کد در پاسخ)؛ وگرنه Mock.
 *    در production بدون پیامک واقعی و بدون DEMO_SHOW_OTP=true، ورود غیرفعال است (امن به‌صورت پیش‌فرض).
 */

const globalKey = Symbol.for("khanenama.auth");
type Holder = { service: AuthService; sms: SmsProvider; store: AuthStore };
const g = globalThis as unknown as Record<symbol, Holder | undefined>;

export const isProduction = () => process.env.NODE_ENV === "production";

export const hasRealSms = () => !!process.env.KAVENEGAR_API_KEY;

/** نمایش کد در پاسخ API: فقط بدون پیامک واقعی، و فقط توسعه یا دموی صریحاً فعال‌شده. */
export const showOtpInResponse = () => !hasRealSms() && (!isProduction() || process.env.DEMO_SHOW_OTP === "true");

export function authConfigError(): string | null {
  if (isProduction()) {
    if (!process.env.DATABASE_URL) return "DATABASE_URL تنظیم نشده است.";
    if ((process.env.SESSION_SECRET ?? "").length < 32) return "SESSION_SECRET باید حداقل ۳۲ نویسه باشد.";
    if (!hasRealSms() && !showOtpInResponse()) return "سرویس پیامک پیکربندی نشده است.";
  }
  return null;
}

async function createStore(): Promise<AuthStore> {
  if (process.env.DATABASE_URL) {
    const { PrismaAuthStore } = await import("./prisma-store");
    return new PrismaAuthStore();
  }
  return new InMemoryAuthStore();
}

export async function getAuth(): Promise<Holder> {
  const cached = g[globalKey];
  if (cached) return cached;
  const secret = process.env.SESSION_SECRET || "dev-only-secret-change-me-dev-only-secret";
  const sms: SmsProvider = hasRealSms() ? new KavenegarSmsProvider(process.env.KAVENEGAR_API_KEY as string, process.env.KAVENEGAR_SENDER || undefined) : new MockSmsProvider(!isProduction());
  const store = await createStore();
  const holder: Holder = { service: new AuthService({ store, sms, secret }), sms, store };
  g[globalKey] = holder;
  return holder;
}

export const SESSION_COOKIE = isProduction() ? "__Host-kh_session" : "kh_session";

export function sessionCookieOptions(expires: Date) {
  return { httpOnly: true, secure: isProduction(), sameSite: "lax" as const, path: "/", expires };
}
