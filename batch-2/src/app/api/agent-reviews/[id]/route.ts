import { ok } from "@/lib/api-handler";
import { readJson } from "@/lib/http";
import { authedMutation } from "@/modules/auth/api";
import { getAgentReviewService } from "@/modules/agent-review/container";

export const dynamic = "force-dynamic";

/** پنهان/نمایان‌سازی نظر توسط ناظر. بدنه: { hidden: boolean } */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    const b = (await readJson(req, 256)) as { hidden?: unknown } | null;
    await (await getAgentReviewService()).setHidden(user, (await params).id, b?.hidden === true);
    return ok();
  });
