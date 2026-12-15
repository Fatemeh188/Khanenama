import { logError } from "@/lib/logger";
import { NextResponse } from "next/server";
import { assertSameOrigin, clientIp, HttpError, readJson, str } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authConfigError, getAuth, showOtpInResponse } from "@/modules/auth/container";
import { AuthError } from "@/modules/auth/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const cfg = authConfigError();
    if (cfg) throw new HttpError(503, "ورود در حال حاضر در دسترس نیست.");
    await enforceRateLimit(clientIp(req), "otp-request", 20, 600, "تعداد درخواست‌ها زیاد است. کمی بعد تلاش کنید."); // Upstash در production، وگرنه درون‌حافظه

    const body = await readJson(req);
    const { service } = await getAuth();
    const r = await service.requestOtp(str(body.phone, 32));
    return NextResponse.json(
      { ok: true, expiresInSec: r.expiresInSec, resendAfterSec: r.resendAfterSec, ...(showOtpInResponse() ? { devCode: r.code } : {}) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}

function errorResponse(e: unknown) {
  const headers = { "Cache-Control": "no-store" };
  if (e instanceof HttpError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status, headers });
  if (e instanceof AuthError) {
    const status = e.code === "INVALID_PHONE" ? 400 : e.code === "SMS_FAILED" ? 502 : 429;
    return NextResponse.json({ ok: false, error: e.message, retryAfterSec: e.retryAfterSec }, { status, headers });
  }
  logError("otp.request", e);
  return NextResponse.json({ ok: false, error: "خطای داخلی. دوباره تلاش کنید." }, { status: 500, headers });
}
