import { test } from "node:test";
import assert from "node:assert/strict";
import { AdminService, AdminError, maskPhone, MANAGEABLE_ROLES, type AdminDeps } from "./service.ts";
import { AuditService } from "../audit/service.ts";
import { InMemoryAuditStore } from "../audit/memory-store.ts";
import { InMemoryAuthStore } from "../auth/memory-store.ts";
import { ForbiddenError } from "../rbac/permissions.ts";
import type { User } from "../auth/types.ts";

async function setup() {
  const auth = new InMemoryAuthStore();
  const audit = new AuditService(new InMemoryAuditStore());
  const mk = async (phone: string, roles: Array<"OWNER" | "AGENT" | "MODERATOR" | "ADMIN"> = [], name?: string) => {
    let u = await auth.upsertUserByPhone(phone, new Date());
    if (name) u = (await auth.updateUserName(u.id, name))!;
    for (const r of roles) u = (await auth.addRole(u.id, r))!;
    return u;
  };
  const admin = await mk("+989121110001", ["ADMIN"], "مدیر");
  const admin2 = await mk("+989121110002", ["ADMIN"]);
  const mod = await mk("+989121110003", ["MODERATOR"]);
  const user = await mk("+989121110004", [], "علی رضایی");
  const stats: AdminDeps["stats"] = async () => ({ properties: { DRAFT: 1, SUBMITTED: 2, NEEDS_INFO: 0, REJECTED: 0, PUBLISHED: 3, EXPIRED: 0 }, openReports: 4, pendingAgents: 5 });
  const svc = new AdminService({ auth, audit, stats });
  return { auth, audit, svc, admin, admin2, mod, user, mk };
}
const code = (p: Promise<unknown>, c: string) => assert.rejects(p, (e: unknown) => e instanceof AdminError && e.code === c);
const fresh = async (auth: InMemoryAuthStore, u: User) => (await auth.getUser(u.id))!;

test("maskPhone: فقط ۴ رقم ابتدا و انتها", () => {
  assert.equal(maskPhone("+989123456789"), "0912•••6789");
  assert.equal(maskPhone("+9891"), "••••");
  assert.equal(maskPhone("+989123456789").includes("34567"), false);
});

test("دسترسی: فقط مدیر؛ ناظر و کاربر عادی ممنوع (نقش‌ها جدا)", async () => {
  const { svc, mod, user } = await setup();
  await assert.rejects(svc.overview(mod), ForbiddenError);
  await assert.rejects(svc.listUsers(user), ForbiddenError);
  await assert.rejects(svc.grantRole(mod, user.id, "AGENT"), ForbiddenError);
  await assert.rejects(svc.setStatus(user, mod.id, "SUSPENDED", "x"), ForbiddenError);
  await code(svc.overview(null), "UNAUTHENTICATED");
});

test("نمای کلی و فهرست کاربران: موبایل پنهان، جست‌وجو، فیلتر و برچسب خود/محافظت‌شده", async () => {
  const { svc, admin } = await setup();
  const o = await svc.overview(admin);
  assert.equal(o.usersByRole.ADMIN, 2);
  assert.equal(o.usersByRole.MODERATOR, 1);
  assert.equal(o.openReports, 4);
  const all = await svc.listUsers(admin);
  assert.equal(all.total, 4);
  assert.ok(all.users.every((u) => u.maskedPhone.includes("•••") && !JSON.stringify(u).includes("+98912")));
  assert.equal(all.users.find((u) => u.id === admin.id)!.isSelf, true);
  assert.equal(all.users.find((u) => u.roles.includes("ADMIN") && !u.isSelf)!.protectedAccount, true);
  assert.equal((await svc.listUsers(admin, { search: "0912111 0004".replace(" ", "") })).total, 1);
  assert.equal((await svc.listUsers(admin, { search: "رضایی" })).total, 1);
  assert.equal((await svc.listUsers(admin, { role: "MODERATOR" })).total, 1);
  assert.equal((await svc.listUsers(admin, { search: "12" })).total, 0); // ارقام کمتر از ۴ ⇒ جست‌وجوی شماره نمی‌شود
});

test("تعلیق: دلیل لازم، نشست‌ها بسته، ورود ممکن نیست، ثبت در دفتر، فعال‌سازی مجدد", async () => {
  const { svc, auth, audit, admin, user } = await setup();
  const sess = await auth.createSession({ tokenHash: "h1", userId: user.id, expiresAt: new Date(Date.now() + 1e6), createdAt: new Date() });
  await code(svc.setStatus(admin, user.id, "SUSPENDED", ""), "VALIDATION");
  assert.equal((await fresh(auth, user)).status, "ACTIVE");
  assert.equal((await audit.list(admin)).total, 0); // اقدام رد شده ⇒ سابقه‌ای نیست
  const v = await svc.setStatus(admin, user.id, "SUSPENDED", "تخلف تکراری");
  assert.equal(v.status, "SUSPENDED");
  assert.equal(await auth.findSession(sess.tokenHash), null);
  await code(svc.setStatus(admin, user.id, "SUSPENDED", "دوباره"), "CONFLICT");
  await svc.setStatus(admin, user.id, "ACTIVE");
  const log = (await audit.list(admin)).items;
  assert.deepEqual(log.map((e) => e.action), ["user.reactivate", "user.suspend"]);
  assert.equal(log[1]!.meta.reason, "تخلف تکراری");
  assert.equal(log[1]!.actorId, admin.id);
  assert.equal(JSON.stringify(log).includes("+98912"), false);
});

test("نقش‌ها: فقط OWNER/AGENT/MODERATOR؛ ADMIN و USER از پنل تغییر نمی‌کنند؛ تکراری/ناموجود خطا", async () => {
  const { svc, auth, admin, user } = await setup();
  assert.deepEqual(MANAGEABLE_ROLES, ["OWNER", "AGENT", "MODERATOR"]);
  await code(svc.grantRole(admin, user.id, "ADMIN"), "VALIDATION");
  await code(svc.grantRole(admin, user.id, "USER"), "VALIDATION");
  await code(svc.grantRole(admin, user.id, "root"), "VALIDATION");
  const v = await svc.grantRole(admin, user.id, "MODERATOR");
  assert.ok(v.roles.includes("MODERATOR"));
  await code(svc.grantRole(admin, user.id, "MODERATOR"), "CONFLICT");
  await svc.revokeRole(admin, user.id, "MODERATOR");
  assert.deepEqual((await fresh(auth, user)).roles, ["USER"]);
  await code(svc.revokeRole(admin, user.id, "AGENT"), "CONFLICT");
  await code(svc.grantRole(admin, "nope", "AGENT"), "NOT_FOUND");
});

test("حفاظت: مدیر روی خودش یا مدیر دیگر اقدام نمی‌کند؛ نقش USER حذف‌شدنی نیست", async () => {
  const { svc, auth, admin, admin2 } = await setup();
  await code(svc.setStatus(admin, admin.id, "SUSPENDED", "خودم"), "CONFLICT");
  await code(svc.setStatus(admin, admin2.id, "SUSPENDED", "دیگری"), "CONFLICT");
  await code(svc.grantRole(admin, admin2.id, "MODERATOR"), "CONFLICT");
  await code(svc.revokeRole(admin, admin.id, "OWNER"), "CONFLICT");
  assert.equal((await fresh(auth, admin2)).status, "ACTIVE");
  const u = await auth.removeRole(admin2.id, "USER");
  assert.ok(u!.roles.includes("USER"));
});

test("اول ثبت، بعد اجرا: اگر دفتر خراب باشد اقدام انجام نمی‌شود (fail-closed)", async () => {
  const { auth, admin, user } = await setup();
  const bad = new AuditService({ append: async () => { throw new Error("down"); }, list: async () => ({ items: [], total: 0 }) });
  const svc = new AdminService({ auth, audit: bad, stats: async () => ({ properties: { DRAFT: 0, SUBMITTED: 0, NEEDS_INFO: 0, REJECTED: 0, PUBLISHED: 0, EXPIRED: 0 }, openReports: 0, pendingAgents: 0 }) });
  await assert.rejects(svc.setStatus(admin, user.id, "SUSPENDED", "تست"));
  await assert.rejects(svc.grantRole(admin, user.id, "AGENT"));
  const u = await fresh(auth, user);
  assert.equal(u.status, "ACTIVE");
  assert.deepEqual(u.roles, ["USER"]);
});

test("تعلیق کاربر: getUserFromToken دیگر او را نمی‌پذیرد (یکپارچه با AuthService)", async () => {
  const { AuthService } = await import("../auth/service.ts");
  const { MockSmsProvider } = await import("../auth/mock-sms.ts");
  const { svc, auth, admin } = await setup();
  const sms = new MockSmsProvider();
  const authSvc = new AuthService({ store: auth, sms, secret: "s".repeat(40) });
  await authSvc.requestOtp("09125550000");
  const { token, user } = await authSvc.verifyOtp("09125550000", sms.lastCode() as string);
  assert.ok(await authSvc.getUserFromToken(token));
  await svc.setStatus(admin, user.id, "SUSPENDED", "تست");
  assert.equal(await authSvc.getUserFromToken(token), null);
});
