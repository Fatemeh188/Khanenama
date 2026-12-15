import { assertSameOrigin, HttpError } from "../../lib/http";
import { toErrorResponse } from "../../lib/api-handler";
import { getCurrentUser } from "../auth/current-user";
import type { User } from "../auth/types";
import { getPropertyService } from "./container";
import type { PropertyService } from "./service";

/** پوشش مشترک مسیرهای تغییردهنده: هم‌مبدأ بودن، کاربر واردشده، سرویس، و نگاشت امن خطا */
export async function mutate(req: Request, fn: (ctx: { user: User; svc: PropertyService }) => Promise<Response>): Promise<Response> {
  try {
    assertSameOrigin(req);
    const user = await getCurrentUser();
    if (!user) throw new HttpError(401, "برای ادامه وارد شوید.");
    return await fn({ user, svc: await getPropertyService() });
  } catch (e) {
    return toErrorResponse(e);
  }
}
