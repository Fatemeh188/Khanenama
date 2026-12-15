import { ok } from "@/lib/api-handler";
import { clientIp, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authedMutation } from "@/modules/auth/api";
import { getMessagingService } from "@/modules/messaging/container";

export const dynamic = "force-dynamic";

/** شروع گفتگو با مالک آگهی. بدنه: { propertyId, body } */
export const POST = (req: Request) =>
  authedMutation(req, async (user) => {
    await enforceRateLimit(clientIp(req), "conversation-start", 20, 600);
    const b = (await readJson(req, 4096)) as { propertyId?: unknown; body?: unknown } | null;
    const c = await (await getMessagingService()).start(user, b?.propertyId, b?.body);
    return ok({ id: c.id }, 201);
  });
