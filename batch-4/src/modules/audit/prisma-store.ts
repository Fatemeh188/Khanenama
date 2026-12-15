import type { Prisma } from "@prisma/client";
import { prisma } from "../auth/prisma-store";
import type { AuditEntry, AuditFilter, AuditStore, NewAuditEntry } from "./types";

type Row = { id: string; actorId: string; actorRoles: string; action: string; targetType: string; targetId: string; meta: unknown; createdAt: Date };
const toEntry = (r: Row): AuditEntry => ({ ...r, action: r.action as AuditEntry["action"], targetType: r.targetType as AuditEntry["targetType"], meta: (r.meta ?? {}) as AuditEntry["meta"] });

/**
 * ⚠️ در این محیط ساخت، Prisma اجرا نشده؛ پس از migrate تأیید شود.
 * فقط create و read؛ هیچ update/delete‌ای روی این جدول در کد نیست. برای تضمین در سطح دیتابیس، دسترسی UPDATE/DELETE را از نقش برنامه بگیرید (docs/SECURITY.md).
 */
export class PrismaAuditStore implements AuditStore {
  async append(e: NewAuditEntry, now: Date) {
    return toEntry(await prisma.auditLog.create({ data: { ...e, meta: e.meta as Prisma.InputJsonValue, createdAt: now } }));
  }
  async list(f: AuditFilter, limit: number, offset: number) {
    const where: Prisma.AuditLogWhereInput = { ...(f.action ? { action: f.action } : {}), ...(f.actorId ? { actorId: f.actorId } : {}), ...(f.targetId ? { targetId: f.targetId } : {}) };
    const [rows, total] = await Promise.all([prisma.auditLog.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: limit, skip: offset }), prisma.auditLog.count({ where })]);
    return { items: rows.map(toEntry), total };
  }
}
