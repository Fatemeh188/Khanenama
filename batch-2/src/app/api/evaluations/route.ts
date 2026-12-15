import { ok } from "@/lib/api-handler";
import { clientIp, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authedMutation } from "@/modules/auth/api";
import { getEvaluationService } from "@/modules/pricing/source";

export const dynamic = "force-dynamic";

/** ذخیره‌ی بررسی قیمت در داشبورد. بدنه: همان فیلدهای فرم. نتیجه همیشه روی سرور دوباره محاسبه می‌شود. */
export const POST = (req: Request) =>
  authedMutation(req, async (user) => {
    await enforceRateLimit(clientIp(req), "evaluation-save", 30, 600);
    const saved = await (await getEvaluationService()).save(user, await readJson(req, 2048));
    return ok({ id: saved.id }, 201);
  });
