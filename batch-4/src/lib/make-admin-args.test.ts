import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMakeAdminArgs as p } from "./make-admin-args.ts";

test("پیش‌فرض ADMIN و نرمال‌سازی شماره (حتی ارقام فارسی)", () => {
  assert.deepEqual(p(["09123456789"]), { ok: true, phone: "+989123456789", role: "ADMIN" });
  assert.deepEqual(p(["۰۹۱۲۳۴۵۶۷۸۹", "moderator"]), { ok: true, phone: "+989123456789", role: "MODERATOR" });
});
test("ورودی نامعتبر رد می‌شود", () => {
  assert.equal(p([]).ok, false);
  assert.equal(p(["123"]).ok, false);
  assert.equal(p(["09123456789", "USER"]).ok, false);
  assert.equal(p(["09123456789", "ADMIN", "x"]).ok, false);
});
