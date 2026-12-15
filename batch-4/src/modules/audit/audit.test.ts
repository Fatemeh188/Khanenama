import { test } from "node:test";
import assert from "node:assert/strict";
import { AuditService, sanitizeMeta } from "./service.ts";
import { InMemoryAuditStore } from "./memory-store.ts";
import { ForbiddenError } from "../rbac/permissions.ts";
import type { User } from "../auth/types.ts";

const mkUser = (id: string, roles: User["roles"]): User => ({ id, phone: "+989120000000", name: null, status: "ACTIVE", roles, createdAt: new Date(0) });
const ADMIN = mkUser("adm", ["USER", "ADMIN"]);
const MOD = mkUser("mod", ["USER", "MODERATOR"]);

test("sanitizeMeta: داده‌ی حساس، کلید نامعتبر و مقدار پیچیده حذف می‌شود؛ متن بریده می‌شود", () => {
  const m = sanitizeMeta({ phone: "+98912", userPhone: "x", otpCode: "1", token: "t", licenseNo: "L1", note: "n".repeat(500), ok: true, n: 3, bad: NaN, obj: { a: 1 }, arr: [1], nul: null, "bad key": 1, role: "AGENT" });
  assert.deepEqual(Object.keys(m).sort(), ["n", "note", "nul", "ok", "role"]);
  assert.equal((m.note as string).length, 200);
  assert.equal(Object.keys(sanitizeMeta(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`k${i}`, i])))).length, 12);
});

test("ثبت و خواندن: فقط مدیر می‌خواند؛ ناظر و کاربر عادی نه", async () => {
  const svc = new AuditService(new InMemoryAuditStore());
  await svc.record({ actor: MOD, action: "property.approve", targetType: "property", targetId: "p1", meta: { note: "ok" } });
  const r = await svc.list(ADMIN);
  assert.equal(r.total, 1);
  assert.equal(r.items[0]!.actorRoles, "MODERATOR,USER");
  await assert.rejects(svc.list(MOD), ForbiddenError);
  await assert.rejects(svc.list(mkUser("u", ["USER"])), ForbiddenError);
  await assert.rejects(svc.list(null), ForbiddenError);
});

test("فیلتر، صفحه‌بندی و ترتیب جدیدترین‌اول؛ فیلتر نامعتبر نادیده گرفته می‌شود", async () => {
  let t = 1000;
  const svc = new AuditService(new InMemoryAuditStore(), () => new Date(t++));
  for (let i = 0; i < 5; i++) await svc.record({ actor: MOD, action: i % 2 ? "report.dismiss" : "property.approve", targetType: "property", targetId: `p${i}` });
  const all = await svc.list(ADMIN, {}, 1, 2);
  assert.equal(all.total, 5);
  assert.deepEqual(all.items.map((x) => x.targetId), ["p4", "p3"]);
  assert.deepEqual((await svc.list(ADMIN, {}, 3, 2)).items.map((x) => x.targetId), ["p0"]);
  assert.equal((await svc.list(ADMIN, { action: "report.dismiss" })).total, 2);
  assert.equal((await svc.list(ADMIN, { targetId: "p2" })).total, 1);
  assert.equal((await svc.list(ADMIN, { action: "nope" as never })).total, 5);
  assert.equal((await svc.list(ADMIN, {}, -3, 9999)).pageSize, 100);
});

test("recordSafe شکست را می‌بلعد ولی record پرتاب می‌کند؛ نمونه‌ی ذخیره‌شده قابل تغییر از بیرون نیست", async () => {
  const bad = { append: async () => { throw new Error("db down"); }, list: async () => ({ items: [], total: 0 }) };
  const svc = new AuditService(bad);
  const orig = console.error; console.error = () => undefined;
  try {
    await assert.rejects(svc.record({ actor: ADMIN, action: "user.suspend", targetType: "user", targetId: "u" }));
    await svc.recordSafe({ actor: ADMIN, action: "user.suspend", targetType: "user", targetId: "u" });
  } finally { console.error = orig; }
  const good = new AuditService(new InMemoryAuditStore());
  const e = await good.record({ actor: ADMIN, action: "role.grant", targetType: "user", targetId: "u", meta: { role: "AGENT" } });
  e.meta.role = "ADMIN";
  assert.equal((await good.list(ADMIN)).items[0]!.meta.role, "AGENT");
});

test("رابط AuditStore فقط append و list دارد (بدون ویرایش/حذف)", () => {
  const s = new InMemoryAuditStore();
  assert.deepEqual(Object.getOwnPropertyNames(Object.getPrototypeOf(s)).filter((n) => n !== "constructor").sort(), ["append", "list"]);
});
