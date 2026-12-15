import { ok } from "@/lib/api-handler";
import { readJson } from "@/lib/http";
import { authedMutation } from "@/modules/auth/api";
import { getAdminService } from "@/modules/admin/container";
import { AdminError } from "@/modules/admin/service";

export const dynamic = "force-dynamic";

/** بدنه: {op: "grant"|"revoke", role} */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    const b = await readJson(req, 1024);
    const svc = await getAdminService();
    const id = (await params).id;
    if (b.op !== "grant" && b.op !== "revoke") throw new AdminError("VALIDATION", "عملیات نامعتبر است.");
    const u = b.op === "revoke" ? await svc.revokeRole(user, id, b.role) : await svc.grantRole(user, id, b.role);
    return ok({ roles: u.roles });
  });
