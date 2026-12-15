import { ok } from "@/lib/api-handler";
import { clientIp, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authedMutation } from "@/modules/auth/api";
import { getQaService } from "@/modules/qa/container";

export const dynamic = "force-dynamic";

/** ثبت پرسش درباره‌ی آگهی (تا تأیید ناظر عمومی نمی‌شود). بدنه: { text } */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    await enforceRateLimit(clientIp(req), "qa-ask", 15, 3600);
    const b = (await readJson(req, 2048)) as { text?: unknown } | null;
    await (await getQaService()).ask(user, (await params).id, b?.text);
    return ok({ pending: true }, 201);
  });
