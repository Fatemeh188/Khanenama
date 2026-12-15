import { logError } from "@/lib/logger";
import { NextResponse } from "next/server";
import { assertSameOrigin, clientIp, HttpError, readJson, str } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authConfigError, getAuth, SESSION_COOKIE, sessionCookieOptions } from "@/modules/auth/container";
import { publicUser } from "@/modules/auth/current-user";
import { AuthError } from "@/modules/auth/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    assertSameOrigin(req);
    if (authConfigError()) throw new HttpError(503, "ورود در حال حاضر در دسترس نیست.");
    await enforceRateLimit(clientIp(req), "otp-verify", 30, 600, "تعداد تلاش‌ها زیاد است. کمی بعد تلاش کنید."); // Upstash در production، وگرنه درون‌حافظه

    const body = await readJson(req);
    const { service } = await getAuth();
    const { token, user, expiresAt } = await service.verifyOtp(str(body.phone, 32), str(body.code, 12));
    const res = NextResponse.json({ ok: true, user: publicUser(user) }, { headers });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
    return res;
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status, headers });
    if (e instanceof AuthError) return NextResponse.json({ ok: false, error: e.message }, { status: 401, headers });
    logError("otp.verify", e);
    return NextResponse.json({ ok: false, error: "خطای داخلی. دوباره تلاش کنید." }, { status: 500, headers });
  }
}
