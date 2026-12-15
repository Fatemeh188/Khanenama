import { randomUUID } from "node:crypto";
import type { NewReport, Report, ReportStatus, ReportStore } from "./types";

export class InMemoryReportStore implements ReportStore {
  private rows: Report[] = [];
  async create(d: NewReport, now: Date) {
    const r: Report = { id: randomUUID(), ...d, status: "OPEN", handledById: null, resolutionNote: null, createdAt: now, handledAt: null };
    this.rows.push(r);
    return { ...r };
  }
  async get(id: string) { const r = this.rows.find((x) => x.id === id); return r ? { ...r } : null; }
  async hasOpen(reporterId: string, propertyId: string) { return this.rows.some((r) => r.reporterId === reporterId && r.propertyId === propertyId && r.status === "OPEN"); }
  async countByReporterSince(reporterId: string, since: Date) { return this.rows.filter((r) => r.reporterId === reporterId && r.createdAt >= since).length; }
  async listOpen(limit: number) { return this.rows.filter((r) => r.status === "OPEN").sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).slice(0, limit).map((r) => ({ ...r })); }
  async update(id: string, patch: Partial<Pick<Report, "status" | "handledById" | "resolutionNote" | "handledAt">>) {
    const r = this.rows.find((x) => x.id === id);
    if (!r) return null;
    Object.assign(r, patch);
    return { ...r };
  }
  async closeOpenForProperty(propertyId: string, status: ReportStatus, handledById: string, note: string | null, now: Date) {
    let n = 0;
    for (const r of this.rows) if (r.propertyId === propertyId && r.status === "OPEN") { Object.assign(r, { status, handledById, resolutionNote: note, handledAt: now }); n++; }
    return n;
  }
}
