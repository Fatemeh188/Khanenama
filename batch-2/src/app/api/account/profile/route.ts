import { NextResponse } from "next/server";
import { assertSameOrigin, HttpError, readJson, str } from "@/lib/http";
import { getAuth } from "@/modules/auth/container";
import { getCurrentUser, publicUser } from "@/modules/auth/current-user";
import { AuthError } from "@/modules/auth/types";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    assertSameOrigin(req);
    const user = await getCurrentUser();
    if (!user) throw new HttpError(401, "برای ادامه وارد شوید.");
    const body = await readJson(req);
    const updated = await (await getAuth()).service.updateName(user.id, str(body.name, 100)); // فقط شناسه‌ی نشست؛ نه ورودی کلاینت
    return NextResponse.json({ ok: true, user: publicUser(updated) }, { headers });
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status, headers });
    if (e instanceof AuthError) return NextResponse.json({ ok: false, error: e.message }, { status: e.code === "INVALID_NAME" ? 400 : 401, headers });
    return NextResponse.json({ ok: false, error: "خطای داخلی." }, { status: 500, headers });
  }
}
