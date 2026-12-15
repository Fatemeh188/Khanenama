import { ok } from "@/lib/api-handler";
import { clientIp, readJson, str } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authedMutation } from "@/modules/auth/api";
import { getReportService } from "@/modules/moderation-container";

export const dynamic = "force-dynamic";

export const POST = (req: Request) =>
  authedMutation(req, async (user) => {
    await enforceRateLimit(clientIp(req), "report", 20, 3600);
    const b = await readJson(req, 2048);
    const r = await (await getReportService()).submit(user, str(b.propertyId, 64), b.reason, str(b.text, 600));
    return ok({ id: r.id }, 201);
  });
