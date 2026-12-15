import { test } from "node:test";
import assert from "node:assert/strict";
import { toErrorResponse, ok } from "./api-handler.ts";
import { HttpError } from "./http.ts";
import { PropertyError } from "../modules/property/types.ts";
import { AppointmentError } from "../modules/appointment/types.ts";
import { ReportError } from "../modules/report/types.ts";
import { AgentError } from "../modules/agent/types.ts";
import { AuthError } from "../modules/auth/types.ts";
import { ForbiddenError } from "../modules/rbac/permissions.ts";

const body = async (r: Response) => (await r.json()) as Record<string, unknown>;

test("نگاشت کد وضعیت خطاها", async () => {
  assert.equal(toErrorResponse(new HttpError(413, "x")).status, 413);
  assert.equal(toErrorResponse(new ForbiddenError("audit:read")).status, 403);
  assert.equal(toErrorResponse(new AuthError("UNAUTHENTICATED", "x")).status, 401);
  const cases: Array<[ConstructorParameters<typeof PropertyError>[0], number]> = [["VALIDATION", 422], ["NOT_FOUND", 404], ["CONFLICT", 409], ["LIMIT", 429], ["BAD_IMAGE", 415], ["UNAUTHENTICATED", 401]];
  for (const [code, status] of cases) assert.equal(toErrorResponse(new PropertyError(code, "m")).status, status, code);
});

test("خطای ناشناخته: ۵۰۰ عمومی بدون نشت جزئیات", async () => {
  const orig = console.error; console.error = () => undefined;
  try {
    const r = toErrorResponse(new Error("connect ECONNREFUSED postgres://user:pass@host/db"));
    assert.equal(r.status, 500);
    const b = await body(r);
    assert.equal(JSON.stringify(b).includes("postgres"), false);
    assert.equal(JSON.stringify(b).includes("pass"), false);
  } finally { console.error = orig; }
});

test("خطای اعتبارسنجی فیلدها را برمی‌گرداند و پاسخ‌ها no-store هستند", async () => {
  const r = toErrorResponse(new PropertyError("VALIDATION", "bad", { title: "کوتاه است" }));
  assert.deepEqual((await body(r)).fields, { title: "کوتاه است" });
  assert.equal(r.headers.get("cache-control"), "no-store");
  assert.equal(ok({ a: 1 }).headers.get("cache-control"), "no-store");
});

test("نگاشت خطاهای بازدید", () => {
  const cases: Array<[ConstructorParameters<typeof AppointmentError>[0], number]> = [["VALIDATION", 422], ["NOT_FOUND", 404], ["CONFLICT", 409], ["LIMIT", 429], ["UNAUTHENTICATED", 401], ["FORBIDDEN", 403]];
  for (const [code, status] of cases) assert.equal(toErrorResponse(new AppointmentError(code, "m")).status, status, code);
});

test("نگاشت خطاهای گزارش و مشاور", () => {
  assert.equal(toErrorResponse(new ReportError("LIMIT", "m")).status, 429);
  assert.equal(toErrorResponse(new ReportError("NOT_FOUND", "m")).status, 404);
  assert.equal(toErrorResponse(new AgentError("VALIDATION", "m")).status, 422);
  assert.equal(toErrorResponse(new AgentError("CONFLICT", "m")).status, 409);
});
