import { ok, toErrorResponse } from "@/lib/api-handler";
import { assertSameOrigin, HttpError } from "@/lib/http";
import { getAuth } from "@/modules/auth/container";
import { getCurrentUser, publicUser } from "@/modules/auth/current-user";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await getCurrentUser();
    if (!user) throw new HttpError(401, "برای ادامه وارد شوید.");
    const updated = await (await getAuth()).service.becomeOwner(user.id); // فقط OWNER؛ نقش دیگری از این مسیر داده نمی‌شود
    return ok({ user: publicUser(updated) });
  } catch (e) {
    return toErrorResponse(e);
  }
}
