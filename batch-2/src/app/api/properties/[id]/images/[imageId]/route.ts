import { ok } from "@/lib/api-handler";
import { mutate } from "@/modules/property/api";

export const dynamic = "force-dynamic";

export const DELETE = (req: Request, { params }: { params: Promise<{ id: string; imageId: string }> }) =>
  mutate(req, async ({ user, svc }) => {
    const { id, imageId } = await params;
    await svc.removeImage(user, id, imageId);
    return ok();
  });
