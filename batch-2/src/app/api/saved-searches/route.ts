import { ok } from "@/lib/api-handler";
import { clientIp, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authedMutation } from "@/modules/auth/api";
import { getSavedSearchService } from "@/modules/saved-search/container";

export const dynamic = "force-dynamic";

/** ذخیره‌ی جست‌وجو. بدنه: { basePath: "/buy"|"/rent", params: {...} }؛ فیلترها روی سرور نرمال و بازبینی می‌شوند. */
export const POST = (req: Request) =>
  authedMutation(req, async (user) => {
    await enforceRateLimit(clientIp(req), "saved-search", 20, 600);
    const body = (await readJson(req, 4096)) as { basePath?: unknown; params?: unknown } | null;
    const s = await (await getSavedSearchService()).save(user, body?.basePath, body?.params);
    return ok({ id: s.id, name: s.name }, 201);
  });
