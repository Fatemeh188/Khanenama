import { ok } from "@/lib/api-handler";
import { PropertyError } from "@/modules/property/types";
import { readJson, str } from "@/lib/http";
import { mutate } from "@/modules/property/api";

export const dynamic = "force-dynamic";

/** تصمیم ناظر درباره‌ی آگهی. بدنه: {decision: approve|reject|needs-info, note?} */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  mutate(req, async ({ user, svc }) => {
    const b = await readJson(req, 2048);
    const decision = b.decision;
    if (decision !== "approve" && decision !== "reject" && decision !== "needs-info") throw new PropertyError("VALIDATION", "تصمیم نامعتبر است.");
    const p = await svc.moderate(user, (await params).id, decision, str(b.note, 600));
    return ok({ status: p.status });
  });
