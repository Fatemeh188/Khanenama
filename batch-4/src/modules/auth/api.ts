import { assertSameOrigin, HttpError } from "../../lib/http";
import { toErrorResponse } from "../../lib/api-handler";
import { getCurrentUser } from "./current-user";
import type { User } from "./types";

/** پوشش مشترک مسیرهای تغییردهنده‌ی نیازمند ورود: هم‌مبدأ بودن، کاربر واردشده و نگاشت امن خطا */
export async function authedMutation(req: Request, fn: (user: User) => Promise<Response>): Promise<Response> {
  try {
    assertSameOrigin(req);
    const user = await getCurrentUser();
    if (!user) throw new HttpError(401, "برای ادامه وارد شوید.");
    return await fn(user);
  } catch (e) {
    return toErrorResponse(e);
  }
}
