import { ok } from "@/lib/api-handler";
import { mutate } from "@/modules/property/api";

export const dynamic = "force-dynamic";

/** کپی آگهی به‌صورت پیش‌نویس (بدون تصاویر) */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  mutate(req, async ({ user, svc }) => {
    const p = await svc.duplicate(user, (await params).id);
    return ok({ id: p.id }, 201);
  });
