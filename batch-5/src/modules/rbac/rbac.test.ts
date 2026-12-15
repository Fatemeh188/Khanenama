import { test } from "node:test";
import assert from "node:assert/strict";
import { can, canEditProperty, requirePermission, ForbiddenError } from "./permissions.ts";
import { safeRedirectPath } from "../../lib/safe-redirect.ts";
import type { Role } from "../auth/types.ts";

const u = (roles: Role[], status: "ACTIVE" | "SUSPENDED" = "ACTIVE", id = "u1") => ({ id, roles, status });

test("کاربر عادی نمی‌تواند آگهی بسازد یا نظارت کند", () => {
  assert.equal(can(u(["USER"]), "property:create"), false);
  assert.equal(can(u(["USER"]), "property:moderate"), false);
  assert.equal(can(u(["USER"]), "favorite:manage"), true);
});

test("مالک و مشاور می‌توانند آگهی بسازند ولی نظارت و مدیریت ندارند", () => {
  for (const r of ["OWNER", "AGENT"] as const) {
    assert.equal(can(u([r]), "property:create"), true);
    assert.equal(can(u([r]), "property:moderate"), false);
    assert.equal(can(u([r]), "user:manage"), false);
  }
});

test("ناظر و مدیر جدا هستند: مدیر خودکار ناظر نیست و برعکس", () => {
  assert.equal(can(u(["MODERATOR"]), "property:moderate"), true);
  assert.equal(can(u(["MODERATOR"]), "user:manage"), false);
  assert.equal(can(u(["MODERATOR"]), "audit:read"), false);
  assert.equal(can(u(["ADMIN"]), "property:moderate"), false);
  assert.equal(can(u(["ADMIN"]), "audit:read"), true);
  assert.equal(can(u(["ADMIN", "MODERATOR"]), "property:moderate"), true);
});

test("کاربر تعلیق‌شده یا ناشناس هیچ دسترسی ندارد", () => {
  assert.equal(can(u(["ADMIN"], "SUSPENDED"), "audit:read"), false);
  assert.equal(can(null, "favorite:manage"), false);
  assert.equal(can(undefined, "favorite:manage"), false);
});

test("requirePermission خطای ForbiddenError پرتاب می‌کند", () => {
  assert.throws(() => requirePermission(u(["USER"]), "audit:read"), ForbiddenError);
  assert.doesNotThrow(() => requirePermission(u(["ADMIN"]), "audit:read"));
});

test("ویرایش آگهی: فقط مالک همان آگهی یا ناظر (IDOR)", () => {
  const prop = { ownerId: "owner-1" };
  assert.equal(canEditProperty(u(["OWNER"], "ACTIVE", "owner-1"), prop), true);
  assert.equal(canEditProperty(u(["OWNER"], "ACTIVE", "owner-2"), prop), false);
  assert.equal(canEditProperty(u(["USER"], "ACTIVE", "owner-1"), prop), false);
  assert.equal(canEditProperty(u(["MODERATOR"], "ACTIVE", "m"), prop), true);
  assert.equal(canEditProperty(u(["ADMIN"], "ACTIVE", "a"), prop), false);
  assert.equal(canEditProperty(null, prop), false);
});

test("safeRedirectPath جلوی Open Redirect را می‌گیرد", () => {
  assert.equal(safeRedirectPath("/buy?x=1"), "/buy?x=1");
  assert.equal(safeRedirectPath("/properties/p-1"), "/properties/p-1");
  for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", "javascript:alert(1)", "evil", "", "/login", "/login?next=/x", "/\u0000x"]) {
    assert.equal(safeRedirectPath(bad), "/account", JSON.stringify(bad));
  }
  assert.equal(safeRedirectPath(null), "/account");
  assert.equal(safeRedirectPath("//x", "/"), "/");
});
