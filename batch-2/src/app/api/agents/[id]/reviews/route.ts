import { ok } from "@/lib/api-handler";
import { clientIp, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authedMutation } from "@/modules/auth/api";
import { getAgentReviewService } from "@/modules/agent-review/container";

export const dynamic = "force-dynamic";

/** ثبت نظر درباره‌ی مشاور (فقط پس از بازدید تأییدشده‌ی گذشته). بدنه: { rating: 1..5, text? } */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    await enforceRateLimit(clientIp(req), "agent-review", 10, 3600);
    const b = (await readJson(req, 2048)) as { rating?: unknown; text?: unknown } | null;
    const r = await (await getAgentReviewService()).submit(user, (await params).id, b?.rating, b?.text);
    return ok({ id: r.id }, 201);
  });
