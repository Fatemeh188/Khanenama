import { test } from "node:test";
import assert from "node:assert/strict";
import { formatError, redact, scrubText } from "./logger.ts";

test("scrubText: موبایل و اعداد طولانی حذف می‌شوند", () => {
  assert.equal(scrubText("fail for +989123456789 and 09121234567"), "fail for [phone] and [phone]");
  assert.equal(scrubText("code 123456 sent"), "code [num] sent");
});
test("redact: کلیدهای حساس و تودرتو", () => {
  const r = redact({ phone: "+989123456789", user: { token: "abc", name: "علی" }, list: [{ otpCode: "1" }], n: 5 }) as Record<string, unknown>;
  assert.equal(r.phone, "[redacted]");
  assert.deepEqual(r.user, { token: "[redacted]", name: "علی" });
  assert.deepEqual(r.list, [{ otpCode: "[redacted]" }]);
  assert.equal(r.n, 5);
});
test("formatError: JSON معتبر و بدون نشت", () => {
  const e = new Error("sms to 09123456789 failed");
  const line = formatError("auth/otp", e, { phone: "+989123456789", note: "x" }, new Date("2026-01-01T00:00:00Z"));
  const o = JSON.parse(line);
  assert.equal(o.level, "error");
  assert.equal(o.scope, "auth/otp");
  assert.equal(o.t, "2026-01-01T00:00:00.000Z");
  assert.ok(!line.includes("9123456789"));
  assert.equal(o.ctx.phone, "[redacted]");
});
test("formatError: مقدار غیر Error هم کار می‌کند", () => assert.equal(JSON.parse(formatError("x", "boom")).message, "unknown"));
