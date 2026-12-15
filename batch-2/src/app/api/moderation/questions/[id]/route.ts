import { ok } from "@/lib/api-handler";
import { readJson } from "@/lib/http";
import { authedMutation } from "@/modules/auth/api";
import { PropertyError } from "@/modules/property/types";
import { getQaService } from "@/modules/qa/container";

export const dynamic = "force-dynamic";

/** تصمیم ناظر درباره‌ی پرسش. بدنه: { decision: "approve"|"reject", note? } */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    const b = (await readJson(req, 1024)) as { decision?: unknown; note?: unknown } | null;
    if (b?.decision !== "approve" && b?.decision !== "reject") throw new PropertyError("VALIDATION", "تصمیم نامعتبر است.");
    await (await getQaService()).moderate(user, (await params).id, b.decision, typeof b.note === "string" ? b.note : undefined);
    return ok();
  });
