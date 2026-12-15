import { requirePermission } from "../rbac/permissions";
import type { AuditService } from "../audit/service";
import type { AuthStore, Role, User, UserStatus } from "../auth/types";
import { cleanText } from "../property/validation";
import type { PropertyStatus } from "../property/types";

export type AdminErrorCode = "VALIDATION" | "NOT_FOUND" | "CONFLICT" | "UNAUTHENTICATED";
export class AdminError extends Error {
  constructor(public readonly code: AdminErrorCode, message: string, public readonly fields?: Record<string, string>) { super(message); this.name = "AdminError"; }
}

/** نقش‌هایی که از پنل قابل اعطا/سلب‌اند. ADMIN عمداً نیست (فقط با SQL) و USER پایه است. */
export const MANAGEABLE_ROLES: Role[] = ["OWNER", "AGENT", "MODERATOR"];
export const PAGE_SIZE = 25;

/** موبایل نیمه‌پنهان برای پنل (کاهش داده‌ی شخصی در نمایش): +989123456789 → 0912•••6789 */
export function maskPhone(e164: string): string {
  const d = e164.replace(/^\+98/, "0").replace(/\D/g, "");
  return d.length >= 8 ? `${d.slice(0, 4)}•••${d.slice(-4)}` : "••••";
}

export interface AdminUserView { id: string; maskedPhone: string; name: string | null; status: UserStatus; roles: Role[]; createdAt: Date; isSelf: boolean; protectedAccount: boolean }

export interface OverviewStats {
  usersByRole: Record<Role, number>;
  properties: Record<PropertyStatus, number>;
  openReports: number;
  pendingAgents: number;
}

export interface AdminDeps {
  auth: AuthStore;
  audit: AuditService;
  /** شمارنده‌های فقط‌خواندنی از ماژول‌های دیگر (مدیر دسترسی ناظر ندارد، پس از سرویس‌های ناظر نمی‌خواند) */
  stats: () => Promise<Omit<OverviewStats, "usersByRole">>;
}

export class AdminService {
  constructor(private readonly deps: AdminDeps) {}

  async overview(admin: User | null | undefined): Promise<OverviewStats> {
    this.need(admin, "user:manage");
    const [usersByRole, rest] = await Promise.all([this.deps.auth.countUsersByRole(), this.deps.stats()]);
    return { usersByRole, ...rest };
  }

  async listUsers(admin: User | null | undefined, q: { search?: string; role?: Role; status?: UserStatus; page?: number } = {}) {
    const a = this.need(admin, "user:manage");
    const page = Math.max(Math.floor(q.page ?? 1) || 1, 1);
    const r = await this.deps.auth.listUsers({ search: q.search ? q.search.slice(0, 40) : undefined, role: q.role, status: q.status }, PAGE_SIZE, (page - 1) * PAGE_SIZE);
    return { users: r.users.map((u) => this.view(u, a)), total: r.total, page, pageSize: PAGE_SIZE };
  }

  /** تعلیق/فعال‌سازی. دلیل برای تعلیق اجباری؛ تعلیق همه‌ی نشست‌های کاربر را می‌بندد. */
  async setStatus(admin: User | null | undefined, userId: string, status: unknown, rawReason?: unknown): Promise<AdminUserView> {
    const a = this.need(admin, "user:manage");
    if (status !== "SUSPENDED" && status !== "ACTIVE") throw new AdminError("VALIDATION", "وضعیت نامعتبر است.");
    const target = await this.target(a, userId);
    if (target.status === status) throw new AdminError("CONFLICT", status === "SUSPENDED" ? "کاربر از قبل معلق است." : "کاربر از قبل فعال است.");
    const reason = cleanText(rawReason, 200);
    if (status === "SUSPENDED" && reason.length < 3) throw new AdminError("VALIDATION", "برای تعلیق، دلیل لازم است.", { reason: "دلیل را بنویسید." });
    // اول ثبت در دفتر (شکست ⇒ اقدام اجرا نمی‌شود)، بعد اجرا
    await this.deps.audit.record({ actor: a, action: status === "SUSPENDED" ? "user.suspend" : "user.reactivate", targetType: "user", targetId: target.id, meta: { reason: reason || null } });
    const updated = await this.deps.auth.setUserStatus(target.id, status);
    if (!updated) throw new AdminError("NOT_FOUND", "کاربر پیدا نشد.");
    if (status === "SUSPENDED") await this.deps.auth.deleteSessionsOfUser(target.id);
    return this.view(updated, a);
  }

  async grantRole(admin: User | null | undefined, userId: string, role: unknown): Promise<AdminUserView> {
    return this.changeRole(admin, userId, role, "grant");
  }
  async revokeRole(admin: User | null | undefined, userId: string, role: unknown): Promise<AdminUserView> {
    return this.changeRole(admin, userId, role, "revoke");
  }

  private async changeRole(admin: User | null | undefined, userId: string, role: unknown, op: "grant" | "revoke"): Promise<AdminUserView> {
    const a = this.need(admin, "role:assign");
    const r = MANAGEABLE_ROLES.find((x) => x === role);
    if (!r) throw new AdminError("VALIDATION", "این نقش از پنل قابل تغییر نیست.", { role: "نقش مجاز نیست." });
    const target = await this.target(a, userId);
    const has = target.roles.includes(r);
    if (op === "grant" && has) throw new AdminError("CONFLICT", "کاربر از قبل این نقش را دارد.");
    if (op === "revoke" && !has) throw new AdminError("CONFLICT", "کاربر این نقش را ندارد.");
    await this.deps.audit.record({ actor: a, action: op === "grant" ? "role.grant" : "role.revoke", targetType: "user", targetId: target.id, meta: { role: r } });
    const updated = op === "grant" ? await this.deps.auth.addRole(target.id, r) : await this.deps.auth.removeRole(target.id, r);
    if (!updated) throw new AdminError("NOT_FOUND", "کاربر پیدا نشد.");
    // تغییر نقش باید فوری اثر کند: نشست‌ها بسته نمی‌شوند چون نقش‌ها هر درخواست از دیتابیس خوانده می‌شود
    return this.view(updated, a);
  }

  // ───── داخلی ─────

  private need(user: User | null | undefined, perm: "user:manage" | "role:assign"): User {
    if (!user || user.status !== "ACTIVE") throw new AdminError("UNAUTHENTICATED", "برای ادامه وارد شوید.");
    requirePermission(user, perm);
    return user;
  }

  /** هدف تغییر: وجود دارد، خود مدیر نیست، و مدیر دیگری نیست */
  private async target(admin: User, userId: string): Promise<User> {
    const t = await this.deps.auth.getUser(String(userId).slice(0, 64));
    if (!t) throw new AdminError("NOT_FOUND", "کاربر پیدا نشد.");
    if (t.id === admin.id) throw new AdminError("CONFLICT", "روی حساب خودتان نمی‌توانید این اقدام را انجام دهید.");
    if (t.roles.includes("ADMIN")) throw new AdminError("CONFLICT", "حساب مدیر از این پنل قابل تغییر نیست.");
    return t;
  }

  private view(u: User, admin: User): AdminUserView {
    return { id: u.id, maskedPhone: maskPhone(u.phone), name: u.name, status: u.status, roles: [...u.roles], createdAt: u.createdAt, isSelf: u.id === admin.id, protectedAccount: u.roles.includes("ADMIN") };
  }
}
