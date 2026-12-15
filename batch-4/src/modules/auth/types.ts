export type Role = "USER" | "OWNER" | "AGENT" | "MODERATOR" | "ADMIN";
export const ROLES: Role[] = ["USER", "OWNER", "AGENT", "MODERATOR", "ADMIN"];
export type UserStatus = "ACTIVE" | "SUSPENDED";

export interface User {
  id: string;
  /** E.164، مثل +989123456789 */
  phone: string;
  name: string | null;
  status: UserStatus;
  roles: Role[];
  createdAt: Date;
}

export interface OtpRecord {
  id: string;
  phone: string;
  /** هش HMAC کد؛ خود کد هرگز ذخیره نمی‌شود */
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  consumedAt: Date | null;
  createdAt: Date;
}

export interface SessionRecord {
  id: string;
  /** SHA-256 توکن؛ خود توکن فقط در کوکی کاربر است */
  tokenHash: string;
  userId: string;
  expiresAt: Date;
  createdAt: Date;
}

/** قرارداد ذخیره‌سازی احراز هویت. دو پیاده‌سازی: InMemoryAuthStore (تست/توسعه) و PrismaAuthStore (Postgres). */
export interface AuthStore {
  countOtpSince(phone: string, since: Date): Promise<number>;
  lastOtpCreatedAt(phone: string): Promise<Date | null>;
  createOtp(input: { phone: string; codeHash: string; expiresAt: Date; createdAt: Date }): Promise<OtpRecord>;
  /** آخرین OTP مصرف‌نشده و منقضی‌نشده */
  getLatestActiveOtp(phone: string, now: Date): Promise<OtpRecord | null>;
  /** افزایش اتمیک شمارنده‌ی تلاش؛ مقدار جدید را برمی‌گرداند */
  incrementOtpAttempts(id: string): Promise<number>;
  /** مصرف اتمیک: فقط یک بار true می‌دهد */
  consumeOtp(id: string, now: Date): Promise<boolean>;
  upsertUserByPhone(phone: string, now: Date): Promise<User>;
  getUser(id: string): Promise<User | null>;
  updateUserName(id: string, name: string): Promise<User | null>;
  /** افزودن نقش (idempotent) */
  addRole(userId: string, role: Role): Promise<User | null>;
  /** حذف نقش (idempotent). نقش USER هرگز حذف نمی‌شود. */
  removeRole(userId: string, role: Role): Promise<User | null>;
  setUserStatus(userId: string, status: UserStatus): Promise<User | null>;
  /** فهرست کاربران برای پنل مدیر. search: ارقام موبایل (جزئی) یا بخشی از نام */
  listUsers(q: { search?: string; role?: Role; status?: UserStatus }, limit: number, offset: number): Promise<{ users: User[]; total: number }>;
  countUsersByRole(): Promise<Record<Role, number>>;
  createSession(input: { tokenHash: string; userId: string; expiresAt: Date; createdAt: Date }): Promise<SessionRecord>;
  findSession(tokenHash: string): Promise<{ session: SessionRecord; user: User } | null>;
  deleteSession(tokenHash: string): Promise<void>;
  deleteSessionsOfUser(userId: string): Promise<void>;
  purgeExpired(now: Date): Promise<void>;
}

export interface SmsProvider {
  send(phone: string, message: string): Promise<void>;
}

export type AuthErrorCode =
  | "INVALID_PHONE"
  | "COOLDOWN"
  | "RATE_LIMITED"
  | "SMS_FAILED"
  | "INVALID_CODE"
  | "UNAUTHENTICATED"
  | "INVALID_NAME";

export class AuthError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    message: string,
    public readonly retryAfterSec?: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}
