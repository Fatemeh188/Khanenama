import { ok } from "@/lib/api-handler";
import { clientIp, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authedMutation } from "@/modules/auth/api";
import { buildHint } from "@/modules/pricing/hint";
import { loadPricedListings } from "@/modules/pricing/source";

export const dynamic = "force-dynamic";

/** پیشنهاد قیمت هنگام ثبت آگهی؛ چیزی ذخیره نمی‌شود. بدنه: فیلدهای فرم آگهی. */
export const POST = (req: Request) =>
  authedMutation(req, async () => {
    await enforceRateLimit(clientIp(req), "price-hint", 30, 600);
    return ok({ hint: buildHint(await readJson(req, 4096), await loadPricedListings()) });
  });
