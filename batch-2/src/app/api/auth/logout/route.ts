import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { assertSameOrigin, HttpError } from "@/lib/http";
import { authConfigError, getAuth, SESSION_COOKIE, sessionCookieOptions } from "@/modules/auth/container";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    assertSameOrigin(req);
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (token && !authConfigError()) await (await getAuth()).service.logout(token);
    const res = NextResponse.json({ ok: true }, { headers });
    res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(new Date(0)), maxAge: 0 });
    return res;
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status, headers });
    return NextResponse.json({ ok: false, error: "خطای داخلی." }, { status: 500, headers });
  }
}
