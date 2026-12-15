import { ok } from "@/lib/api-handler";
import { clientIp, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authedMutation } from "@/modules/auth/api";
import { getMessagingService } from "@/modules/messaging/container";

export const dynamic = "force-dynamic";

export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    await enforceRateLimit(clientIp(req), "message-send", 60, 600);
    const b = (await readJson(req, 4096)) as { body?: unknown } | null;
    const m = await (await getMessagingService()).send(user, (await params).id, b?.body);
    return ok({ id: m.id }, 201);
  });
