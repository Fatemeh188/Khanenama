import { prisma } from "../auth/prisma-store";
import type { NewReport, Report, ReportStatus, ReportStore } from "./types";

/** ⚠️ در این محیط ساخت، Prisma اجرا نشده؛ پس از migrate تأیید شود. */
export class PrismaReportStore implements ReportStore {
  create(d: NewReport, now: Date): Promise<Report> { return prisma.report.create({ data: { ...d, createdAt: now } }) as Promise<Report>; }
  get(id: string): Promise<Report | null> { return prisma.report.findUnique({ where: { id } }) as Promise<Report | null>; }
  async hasOpen(reporterId: string, propertyId: string) { return (await prisma.report.count({ where: { reporterId, propertyId, status: "OPEN" } })) > 0; }
  countByReporterSince(reporterId: string, since: Date) { return prisma.report.count({ where: { reporterId, createdAt: { gte: since } } }); }
  listOpen(limit: number): Promise<Report[]> { return prisma.report.findMany({ where: { status: "OPEN" }, orderBy: { createdAt: "asc" }, take: limit }) as Promise<Report[]>; }
  async update(id: string, patch: Partial<Pick<Report, "status" | "handledById" | "resolutionNote" | "handledAt">>) {
    try { return (await prisma.report.update({ where: { id }, data: patch })) as Report; } catch { return null; }
  }
  async closeOpenForProperty(propertyId: string, status: ReportStatus, handledById: string, note: string | null, now: Date) {
    return (await prisma.report.updateMany({ where: { propertyId, status: "OPEN" }, data: { status, handledById, resolutionNote: note, handledAt: now } })).count;
  }
}
