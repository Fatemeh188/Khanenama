import { ok } from "@/lib/api-handler";
import { authedMutation } from "@/modules/auth/api";
import { getSavedSearchService } from "@/modules/saved-search/container";

export const dynamic = "force-dynamic";

export const DELETE = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    await (await getSavedSearchService()).remove(user, (await params).id);
    return ok();
  });
