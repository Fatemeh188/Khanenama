import { randomUUID } from "node:crypto";
import type { AuthStore, OtpRecord, Role, SessionRecord, User } from "./types";

/**
 * ذخیره‌ساز درون‌حافظه — فقط برای تست و توسعه‌ی محلی.
 * روی Vercel (Serverless) بین درخواست‌ها پایدار نیست؛ در production باید PrismaAuthStore استفاده شود.
 */
export class InMemoryAuthStore implements AuthStore {
  private otps: OtpRecord[] = [];
  private users = new Map<string, User>();
  private sessions = new Map<string, SessionRecord>();

  async countOtpSince(phone: string, since: Date) {
    return this.otps.filter((o) => o.phone === phone && o.createdAt >= since).length;
  }
  async lastOtpCreatedAt(phone: string) {
    const list = this.otps.filter((o) => o.phone === phone);
    return list.length ? new Date(Math.max(...list.map((o) => o.createdAt.getTime()))) : null;
  }
  async createOtp(input: { phone: string; codeHash: string; expiresAt: Date; createdAt: Date }) {
    const rec: OtpRecord = { id: randomUUID(), attempts: 0, consumedAt: null, ...input };
    this.otps.push(rec);
    return { ...rec };
  }
  async getLatestActiveOtp(phone: string, now: Date) {
    const list = this.otps
      .filter((o) => o.phone === phone && !o.consumedAt && o.expiresAt > now)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return list[0] ? { ...list[0] } : null;
  }
  async incrementOtpAttempts(id: string) {
    const o = this.otps.find((x) => x.id === id);
    if (!o) return Number.MAX_SAFE_INTEGER;
    o.attempts += 1;
    return o.attempts;
  }
  async consumeOtp(id: string, now: Date) {
    const o = this.otps.find((x) => x.id === id);
    if (!o || o.consumedAt) return false;
    o.consumedAt = now;
    return true;
  }
  async upsertUserByPhone(phone: string, now: Date) {
    const existing = [...this.users.values()].find((u) => u.phone === phone);
    if (existing) return { ...existing, roles: [...existing.roles] };
    const user: User = { id: randomUUID(), phone, name: null, status: "ACTIVE", roles: ["USER"], createdAt: now };
    this.users.set(user.id, user);
    return { ...user, roles: [...user.roles] };
  }
  async getUser(id: string) {
    const u = this.users.get(id);
    return u ? { ...u, roles: [...u.roles] } : null;
  }
  async updateUserName(id: string, name: string) {
    const u = this.users.get(id);
    if (!u) return null;
    u.name = name;
    return { ...u, roles: [...u.roles] };
  }
  async addRole(userId: string, role: Role) {
    const u = this.users.get(userId);
    if (!u) return null;
    if (!u.roles.includes(role)) u.roles.push(role);
    return { ...u, roles: [...u.roles] };
  }
  async removeRole(userId: string, role: Role) {
    const u = this.users.get(userId);
    if (!u) return null;
    if (role !== "USER") u.roles = u.roles.filter((r) => r !== role);
    return { ...u, roles: [...u.roles] };
  }
  async setUserStatus(userId: string, status: User["status"]) {
    const u = this.users.get(userId);
    if (!u) return null;
    u.status = status;
    return { ...u, roles: [...u.roles] };
  }
  async listUsers(q: { search?: string; role?: Role; status?: User["status"] }, limit: number, offset: number) {
    const digits = (q.search ?? "").replace(/\D/g, "").replace(/^0+/, "");
    const text = (q.search ?? "").trim().toLowerCase();
    const all = [...this.users.values()].filter((u) =>
      (!q.role || u.roles.includes(q.role)) && (!q.status || u.status === q.status) &&
      (!text || (digits.length >= 4 && u.phone.includes(digits)) || (u.name ?? "").toLowerCase().includes(text)))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return { users: all.slice(offset, offset + limit).map((u) => ({ ...u, roles: [...u.roles] })), total: all.length };
  }
  async countUsersByRole() {
    const out: Record<Role, number> = { USER: 0, OWNER: 0, AGENT: 0, MODERATOR: 0, ADMIN: 0 };
    for (const u of this.users.values()) for (const r of u.roles) out[r] += 1;
    return out;
  }
  async createSession(input: { tokenHash: string; userId: string; expiresAt: Date; createdAt: Date }) {
    const s: SessionRecord = { id: randomUUID(), ...input };
    this.sessions.set(s.tokenHash, s);
    return { ...s };
  }
  async findSession(tokenHash: string) {
    const s = this.sessions.get(tokenHash);
    if (!s) return null;
    const user = this.users.get(s.userId);
    return user ? { session: { ...s }, user: { ...user, roles: [...user.roles] } } : null;
  }
  async deleteSession(tokenHash: string) {
    this.sessions.delete(tokenHash);
  }
  async deleteSessionsOfUser(userId: string) {
    for (const [k, s] of this.sessions) if (s.userId === userId) this.sessions.delete(k);
  }
  async purgeExpired(now: Date) {
    this.otps = this.otps.filter((o) => o.expiresAt > new Date(now.getTime() - 24 * 3600_000));
    for (const [k, s] of this.sessions) if (s.expiresAt <= now) this.sessions.delete(k);
  }

  /** فقط برای تست: تنظیم نقش‌ها / وضعیت */
  __setRoles(userId: string, roles: Role[]) {
    const u = this.users.get(userId);
    if (u) u.roles = roles;
  }
  __setStatus(userId: string, status: User["status"]) {
    const u = this.users.get(userId);
    if (u) u.status = status;
  }
}
