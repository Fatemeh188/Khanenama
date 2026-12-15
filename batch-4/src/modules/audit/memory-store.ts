import { randomUUID } from "node:crypto";
import type { AuditEntry, AuditFilter, AuditStore, NewAuditEntry } from "./types";

export class InMemoryAuditStore implements AuditStore {
  private rows: AuditEntry[] = [];
  async append(e: NewAuditEntry, now: Date) {
    const row: AuditEntry = { id: randomUUID(), ...e, meta: { ...e.meta }, createdAt: now };
    this.rows.push(row);
    return { ...row, meta: { ...row.meta } };
  }
  async list(f: AuditFilter, limit: number, offset: number) {
    // جدیدترین اول؛ در برابری زمان، ترتیب درج (قطعی؛ نه شناسه‌ی تصادفی)
    const all = this.rows.map((r, seq) => ({ r, seq }))
      .filter(({ r }) => (!f.action || r.action === f.action) && (!f.actorId || r.actorId === f.actorId) && (!f.targetId || r.targetId === f.targetId))
      .sort((a, b) => b.r.createdAt.getTime() - a.r.createdAt.getTime() || b.seq - a.seq)
      .map(({ r }) => r);
    return { items: all.slice(offset, offset + limit).map((r) => ({ ...r, meta: { ...r.meta } })), total: all.length };
  }
}
