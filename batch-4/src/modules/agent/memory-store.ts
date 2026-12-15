import { randomUUID } from "node:crypto";
import type { AgentInput, AgentProfile, AgentStatus, AgentStore } from "./types";

export class InMemoryAgentStore implements AgentStore {
  private rows = new Map<string, AgentProfile>(); // کلید: userId
  async getByUser(userId: string) { const r = this.rows.get(userId); return r ? { ...r } : null; }
  async getById(id: string) { const r = [...this.rows.values()].find((x) => x.id === id); return r ? { ...r } : null; }
  async upsert(userId: string, input: AgentInput, status: AgentStatus, now: Date) {
    const cur = this.rows.get(userId);
    const row: AgentProfile = { id: cur?.id ?? randomUUID(), userId, ...input, status, reviewNote: null, createdAt: cur?.createdAt ?? now, updatedAt: now, verifiedAt: null };
    this.rows.set(userId, row);
    return { ...row };
  }
  async update(userId: string, patch: Partial<Pick<AgentProfile, "status" | "reviewNote" | "verifiedAt" | "agency" | "bio" | "experienceYears" | "neighborhoods" | "services">>, now: Date) {
    const r = this.rows.get(userId);
    if (!r) return null;
    Object.assign(r, patch, { updatedAt: now });
    return { ...r };
  }
  async listByStatus(status: AgentStatus, limit: number) {
    return [...this.rows.values()].filter((r) => r.status === status).sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime()).slice(0, limit).map((r) => ({ ...r }));
  }
}
