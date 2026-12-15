import { ok } from "@/lib/api-handler";
import { readJson, str } from "@/lib/http";
import { authedMutation } from "@/modules/auth/api";
import { getAgentService } from "@/modules/moderation-container";

export const dynamic = "force-dynamic";

/** بدنه: {decision: verify|reject, note?} */
export const POST = (req: Request, { params }: { params: Promise<{ userId: string }> }) =>
  authedMutation(req, async (user) => {
    const b = await readJson(req, 2048);
    const p = await (await getAgentService()).decide(user, (await params).userId, b.decision, str(b.note, 600));
    return ok({ status: p.status });
  });
