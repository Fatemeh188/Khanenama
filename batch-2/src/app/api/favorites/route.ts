import { ok } from "@/lib/api-handler";
import { readJson, str } from "@/lib/http";
import { mutate } from "@/modules/property/api";

export const dynamic = "force-dynamic";

export const POST = (req: Request) =>
  mutate(req, async ({ user, svc }) => {
    const favorite = await svc.toggleFavorite(user, str((await readJson(req)).propertyId, 64));
    return ok({ favorite });
  });
