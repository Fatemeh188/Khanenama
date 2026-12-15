import { ok } from "@/lib/api-handler";
import { readJson } from "@/lib/http";
import { mutate } from "@/modules/property/api";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const PATCH = (req: Request, { params }: Ctx) =>
  mutate(req, async ({ user, svc }) => {
    const p = await svc.update(user, (await params).id, await readJson(req, 8192));
    return ok({ id: p.id, status: p.status });
  });

export const DELETE = (req: Request, { params }: Ctx) =>
  mutate(req, async ({ user, svc }) => {
    await svc.remove(user, (await params).id);
    return ok();
  });
