import { ok } from "@/lib/api-handler";
import { clientIp, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authedMutation } from "@/modules/auth/api";
import { getQaService } from "@/modules/qa/container";

export const dynamic = "force-dynamic";

/** پاسخ مالک. بدنه: { text } */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    await enforceRateLimit(clientIp(req), "qa-answer", 30, 3600);
    const b = (await readJson(req, 2048)) as { text?: unknown } | null;
    await (await getQaService()).answer(user, (await params).id, b?.text);
    return ok();
  });
