import { ok } from "@/lib/api-handler";
import { readJson } from "@/lib/http";
import { authedMutation } from "@/modules/auth/api";
import { getAdminService } from "@/modules/admin/container";

export const dynamic = "force-dynamic";

/** بدنه: {status: "SUSPENDED"|"ACTIVE", reason?} — دسترسی و محافظت‌ها در AdminService */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    const b = await readJson(req, 2048);
    const u = await (await getAdminService()).setStatus(user, (await params).id, b.status, b.reason);
    return ok({ status: u.status });
  });
