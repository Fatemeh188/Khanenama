import { ok } from "@/lib/api-handler";
import { readJson, str } from "@/lib/http";
import { authedMutation } from "@/modules/auth/api";
import { getNotificationService } from "@/modules/appointment/container";

export const dynamic = "force-dynamic";

/** بدنه: {id} برای یک اعلان، یا {} / {all:true} برای همه. همیشه فقط اعلان‌های خود کاربر. */
export const POST = (req: Request) =>
  authedMutation(req, async (user) => {
    const b = await readJson(req, 512);
    const svc = await getNotificationService();
    const id = str(b.id, 64);
    if (id) return ok({ updated: (await svc.markRead(user.id, id)) ? 1 : 0 });
    return ok({ updated: await svc.markAllRead(user.id) });
  });
