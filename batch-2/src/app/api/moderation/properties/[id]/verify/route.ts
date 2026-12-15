import { ok } from "@/lib/api-handler";
import { readJson } from "@/lib/http";
import { mutate } from "@/modules/property/api";
import { PropertyError } from "@/modules/property/types";
import { requirePermission } from "@/modules/rbac/permissions";
import { getAuditService } from "@/modules/audit/container";
import { getVerificationStore } from "@/modules/verification/container";

export const dynamic = "force-dynamic";

/** نشان «بررسی‌شده توسط ناظر». بدنه: { verified: boolean }. فقط ناظر و فقط برای آگهی منتشرشده. */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  mutate(req, async ({ user, svc }) => {
    requirePermission(user, "property:moderate");
    const b = await readJson(req, 512);
    if (typeof b.verified !== "boolean") throw new PropertyError("VALIDATION", "مقدار نامعتبر است.");
    const id = String((await params).id).slice(0, 64);
    const r = await svc.getForViewer(user, id);
    if (!r || r.property.status !== "PUBLISHED") throw new PropertyError("NOT_FOUND", "آگهی منتشرشده‌ای پیدا نشد.");
    const store = await getVerificationStore();
    if (b.verified) await store.set({ propertyId: id, verifiedById: user.id, verifiedAt: new Date() }); else await store.clear(id);
    await (await getAuditService()).recordSafe({ actor: user, action: b.verified ? "property.verify" : "property.unverify", targetType: "property", targetId: id, meta: {} });
    return ok({ verified: b.verified });
  });
