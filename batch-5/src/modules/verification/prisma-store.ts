import { prisma } from "../auth/prisma-store";
import type { Verification, VerificationStore } from "./index";

/** ⚠️ روی Postgres واقعی اجرا نشده. */
export class PrismaVerificationStore implements VerificationStore {
  async set(v: Verification) { await prisma.propertyVerification.upsert({ where: { propertyId: v.propertyId }, create: v, update: { verifiedById: v.verifiedById, verifiedAt: v.verifiedAt } }); }
  async clear(propertyId: string) { await prisma.propertyVerification.deleteMany({ where: { propertyId } }); }
  async verifiedAmong(ids: string[]) { return new Set((await prisma.propertyVerification.findMany({ where: { propertyId: { in: ids } }, select: { propertyId: true } })).map((r) => r.propertyId)); }
}
