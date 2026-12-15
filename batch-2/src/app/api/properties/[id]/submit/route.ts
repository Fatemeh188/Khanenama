import { ok } from "@/lib/api-handler";
import { mutate } from "@/modules/property/api";

export const dynamic = "force-dynamic";

export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  mutate(req, async ({ user, svc }) => {
    const p = await svc.submit(user, (await params).id);
    return ok({ status: p.status });
  });
