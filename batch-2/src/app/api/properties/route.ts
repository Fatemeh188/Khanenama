import { ok } from "@/lib/api-handler";
import { readJson } from "@/lib/http";
import { mutate } from "@/modules/property/api";

export const dynamic = "force-dynamic";

export const POST = (req: Request) =>
  mutate(req, async ({ user, svc }) => {
    const p = await svc.create(user, await readJson(req, 8192));
    return ok({ id: p.id }, 201);
  });
