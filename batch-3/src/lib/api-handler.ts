import { logError } from "./logger";
import { AuthError } from "../modules/auth/types";
import { ForbiddenError } from "../modules/rbac/permissions";
import { PropertyError } from "../modules/property/types";
import { AppointmentError } from "../modules/appointment/types";
import { ReportError } from "../modules/report/types";
import { AgentError } from "../modules/agent/types";
import { AdminError } from "../modules/admin/service";
import { HttpError } from "./http";

const NO_STORE = { "Cache-Control": "no-store" };

/** تبدیل هر خطا به پاسخ JSON امن و یکدست. جزئیات داخلی (stack، پیام دیتابیس) هرگز به کلاینت نمی‌رسد. */
export function toErrorResponse(e: unknown): Response {
  if (e instanceof HttpError) return Response.json({ ok: false, error: e.message }, { status: e.status, headers: NO_STORE });
  if (e instanceof ForbiddenError) return Response.json({ ok: false, error: e.message }, { status: 403, headers: NO_STORE });
  if (e instanceof AuthError) return Response.json({ ok: false, error: e.message }, { status: e.code === "UNAUTHENTICATED" ? 401 : 400, headers: NO_STORE });
  if (e instanceof PropertyError) {
    const status = { VALIDATION: 422, NOT_FOUND: 404, FORBIDDEN: 403, UNAUTHENTICATED: 401, CONFLICT: 409, LIMIT: 429, BAD_IMAGE: 415 }[e.code];
    return Response.json({ ok: false, error: e.message, fields: e.fields }, { status, headers: NO_STORE });
  }
  if (e instanceof ReportError || e instanceof AgentError) {
    const status = { VALIDATION: 422, NOT_FOUND: 404, UNAUTHENTICATED: 401, CONFLICT: 409, LIMIT: 429 }[e.code as "VALIDATION" | "NOT_FOUND" | "UNAUTHENTICATED" | "CONFLICT" | "LIMIT"] ?? 400;
    return Response.json({ ok: false, error: e.message, fields: e.fields }, { status, headers: NO_STORE });
  }
  if (e instanceof AppointmentError) {
    const status = { VALIDATION: 422, NOT_FOUND: 404, FORBIDDEN: 403, UNAUTHENTICATED: 401, CONFLICT: 409, LIMIT: 429 }[e.code];
    return Response.json({ ok: false, error: e.message, fields: e.fields }, { status, headers: NO_STORE });
  }
  if (e instanceof AdminError) {
    const status = { VALIDATION: 422, NOT_FOUND: 404, CONFLICT: 409, UNAUTHENTICATED: 401 }[e.code];
    return Response.json({ ok: false, error: e.message, fields: e.fields }, { status, headers: NO_STORE });
  }
  logError("api", e);
  return Response.json({ ok: false, error: "خطای داخلی. دوباره تلاش کنید." }, { status: 500, headers: NO_STORE });
}

export const ok = (data: Record<string, unknown> = {}, status = 200) => Response.json({ ok: true, ...data }, { status, headers: NO_STORE });
