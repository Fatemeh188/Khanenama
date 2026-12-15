import { ok } from "@/lib/api-handler";
import { readJson, str } from "@/lib/http";
import { authedMutation } from "@/modules/auth/api";
import { getReportService } from "@/modules/moderation-container";

export const dynamic = "force-dynamic";

/** بدنه: {decision: dismiss|resolve|take-down, note?} */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    const b = await readJson(req, 2048);
    const r = await (await getReportService()).handle(user, (await params).id, b.decision, str(b.note, 600));
    return ok({ status: r.status });
  });
