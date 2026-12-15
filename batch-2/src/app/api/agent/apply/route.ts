import { ok } from "@/lib/api-handler";
import { clientIp, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authedMutation } from "@/modules/auth/api";
import { getAgentService } from "@/modules/moderation-container";

export const dynamic = "force-dynamic";

/** ثبت/ویرایش درخواست مشاور. بدنه: فیلدهای فرم. */
export const POST = (req: Request) =>
  authedMutation(req, async (user) => {
    await enforceRateLimit(clientIp(req), "agent-apply", 15, 3600);
    const p = await (await getAgentService()).apply(user, await readJson(req, 4096));
    return ok({ status: p.status });
  });
