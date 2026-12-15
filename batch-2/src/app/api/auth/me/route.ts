import { NextResponse } from "next/server";
import { getCurrentUser, publicUser } from "@/modules/auth/current-user";

export const dynamic = "force-dynamic";

/** وضعیت ورود برای هدر سایت. پاسخ هرگز کش نمی‌شود. */
export async function GET() {
  const user = await getCurrentUser().catch(() => null);
  return NextResponse.json({ user: user ? publicUser(user) : null }, { headers: { "Cache-Control": "no-store" } });
}
