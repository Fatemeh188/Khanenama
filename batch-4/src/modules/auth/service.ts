import { generateOtpCode, generateSessionToken, hashOtp, hashSessionToken, safeEqualHex } from "./crypto";
import { AuthError, type AuthStore, type SmsProvider, type User } from "./types";
import { normalizeIranMobile } from "../../lib/format/phone";
import { toEnglishDigits } from "../../lib/format/digits";

export interface AuthConfig {
  otpTtlSec: number;
  cooldownSec: number;
  maxRequestsPerHour: number;
  maxVerifyAttempts: number;
  sessionTtlSec: number;
}

export const DEFAULT_AUTH_CONFIG: AuthConfig = {
  otpTtlSec: 120,
  cooldownSec: 60,
  maxRequestsPerHour: 5,
  maxVerifyAttempts: 5,
  sessionTtlSec: 30 * 24 * 3600,
};

export interface AuthDeps {
  store: AuthStore;
  sms: SmsProvider;
  /** راز سرور برای HMAC (حداقل ۳۲ نویسه در production) */
  secret: string;
  now?: () => Date;
  config?: Partial<AuthConfig>;
}

const GENERIC_BAD_CODE = "کد نادرست است یا منقضی شده. دوباره تلاش کنید.";

export class AuthService {
  private readonly store: AuthStore;
  private readonly sms: SmsProvider;
  private readonly secret: string;
  private readonly now: () => Date;
  readonly config: AuthConfig;

  constructor(deps: AuthDeps) {
    this.store = deps.store;
    this.sms = deps.sms;
    this.secret = deps.secret;
    this.now = deps.now ?? (() => new Date());
    this.config = { ...DEFAULT_AUTH_CONFIG, ...deps.config };
  }

  /**
   * درخواست کد. پاسخ برای هر شماره‌ی معتبر یکسان است (وجود/عدم وجود حساب لو نمی‌رود).
   * `code` فقط برای نمایش در حالت توسعه برگردانده می‌شود و باید توسط لایه‌ی HTTP فیلتر شود.
   */
  async requestOtp(rawPhone: string): Promise<{ phone: string; expiresInSec: number; resendAfterSec: number; code: string }> {
    const phone = normalizeIranMobile(rawPhone);
    if (!phone) throw new AuthError("INVALID_PHONE", "شماره موبایل معتبر نیست. مثال: ۰۹۱۲۳۴۵۶۷۸۹");

    const now = this.now();
    const last = await this.store.lastOtpCreatedAt(phone);
    if (last) {
      const elapsed = (now.getTime() - last.getTime()) / 1000;
      if (elapsed < this.config.cooldownSec) {
        const wait = Math.ceil(this.config.cooldownSec - elapsed);
        throw new AuthError("COOLDOWN", `لطفاً ${wait} ثانیه‌ی دیگر دوباره تلاش کنید.`, wait);
      }
    }
    const hourAgo = new Date(now.getTime() - 3600_000);
    if ((await this.store.countOtpSince(phone, hourAgo)) >= this.config.maxRequestsPerHour) {
      throw new AuthError("RATE_LIMITED", "تعداد درخواست‌ها زیاد است. بعداً دوباره تلاش کنید.", 3600);
    }

    const code = generateOtpCode();
    await this.store.createOtp({
      phone,
      codeHash: hashOtp(this.secret, phone, code),
      expiresAt: new Date(now.getTime() + this.config.otpTtlSec * 1000),
      createdAt: now,
    });
    try {
      await this.sms.send(phone, `کد ورود خانه‌نما: ${code}\nاین کد را به هیچ‌کس ندهید.`);
    } catch {
      throw new AuthError("SMS_FAILED", "ارسال پیامک ممکن نشد. کمی بعد دوباره تلاش کنید.");
    }
    return { phone, expiresInSec: this.config.otpTtlSec, resendAfterSec: this.config.cooldownSec, code };
  }

  /** تأیید کد و ساخت Session. همه‌ی شکست‌ها پیام عمومی یکسان دارند. */
  async verifyOtp(rawPhone: string, rawCode: string): Promise<{ token: string; user: User; expiresAt: Date }> {
    const phone = normalizeIranMobile(rawPhone);
    const code = toEnglishDigits(String(rawCode)).trim();
    if (!phone || !/^\d{6}$/.test(code)) throw new AuthError("INVALID_CODE", GENERIC_BAD_CODE);

    const now = this.now();
    const otp = await this.store.getLatestActiveOtp(phone, now);
    if (!otp) throw new AuthError("INVALID_CODE", GENERIC_BAD_CODE);

    // ابتدا تلاش را می‌شماریم (حتی اگر درست باشد) تا درخواست‌های هم‌زمان نتوانند حد را دور بزنند
    const attempts = await this.store.incrementOtpAttempts(otp.id);
    if (attempts > this.config.maxVerifyAttempts) throw new AuthError("INVALID_CODE", GENERIC_BAD_CODE);

    if (!safeEqualHex(hashOtp(this.secret, phone, code), otp.codeHash)) throw new AuthError("INVALID_CODE", GENERIC_BAD_CODE);
    if (!(await this.store.consumeOtp(otp.id, now))) throw new AuthError("INVALID_CODE", GENERIC_BAD_CODE);

    const user = await this.store.upsertUserByPhone(phone, now);
    if (user.status !== "ACTIVE") throw new AuthError("INVALID_CODE", GENERIC_BAD_CODE);

    // هر ورود، توکن کاملاً جدید می‌سازد (جلوگیری از Session Fixation)
    const token = generateSessionToken();
    const expiresAt = new Date(now.getTime() + this.config.sessionTtlSec * 1000);
    await this.store.createSession({ tokenHash: hashSessionToken(token), userId: user.id, expiresAt, createdAt: now });
    return { token, user, expiresAt };
  }

  /** کاربر فعلی از روی توکن کوکی؛ نامعتبر/منقضی/تعلیق‌شده → null */
  async getUserFromToken(token: string | undefined | null): Promise<User | null> {
    if (!token || token.length > 128) return null;
    const found = await this.store.findSession(hashSessionToken(token));
    if (!found) return null;
    if (found.session.expiresAt <= this.now()) {
      await this.store.deleteSession(found.session.tokenHash);
      return null;
    }
    return found.user.status === "ACTIVE" ? found.user : null;
  }

  async logout(token: string | undefined | null): Promise<void> {
    if (token) await this.store.deleteSession(hashSessionToken(token));
  }

  async logoutEverywhere(userId: string): Promise<void> {
    await this.store.deleteSessionsOfUser(userId);
  }

  async updateName(userId: string, rawName: string): Promise<User> {
    const name = rawName.replace(/\s+/g, " ").trim();
    if (name.length < 2 || name.length > 60 || /[<>]/.test(name)) throw new AuthError("INVALID_NAME", "نام باید بین ۲ تا ۶۰ نویسه باشد و شامل نمادهای نامجاز نباشد.");
    const user = await this.store.updateUserName(userId, name);
    if (!user) throw new AuthError("UNAUTHENTICATED", "برای ادامه وارد شوید.");
    return user;
  }

  /**
   * فعال‌سازی نقش «مالک» توسط خود کاربر (برای ثبت آگهی). نقش مشاور/ناظر/مدیر هرگز از این مسیر داده نمی‌شود؛
   * مشاور پس از تأیید ناظر (فاز ۷) و بقیه فقط توسط مدیر.
   */
  async becomeOwner(userId: string): Promise<User> {
    const user = await this.store.addRole(userId, "OWNER");
    if (!user) throw new AuthError("UNAUTHENTICATED", "برای ادامه وارد شوید.");
    return user;
  }

  /**
   * اعطای نقش مشاور — فقط برای فراخوانی داخلی پس از تأیید ناظر (AgentApplicationService).
   * هیچ مسیر HTTP مستقیمی به آن نمی‌رسد و نقش‌های ناظر/مدیر هرگز از اینجا داده نمی‌شوند.
   */
  async grantRole(userId: string, role: "AGENT"): Promise<User> {
    if (role !== "AGENT") throw new AuthError("INVALID_CODE", "نقش نامعتبر است.");
    const user = await this.store.addRole(userId, role);
    if (!user) throw new AuthError("UNAUTHENTICATED", "کاربر پیدا نشد.");
    return user;
  }

  async purgeExpired(): Promise<void> {
    await this.store.purgeExpired(this.now());
  }
}
