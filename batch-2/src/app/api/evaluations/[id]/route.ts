import { ok } from "@/lib/api-handler";
import { authedMutation } from "@/modules/auth/api";
import { getEvaluationService } from "@/modules/pricing/source";

export const dynamic = "force-dynamic";

export const DELETE = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    await (await getEvaluationService()).remove(user, (await params).id);
    return ok();
  });
