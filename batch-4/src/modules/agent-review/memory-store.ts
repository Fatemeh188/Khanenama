import { randomUUID } from "node:crypto";
import type { AgentReview, AgentReviewStore } from "./types";

export class InMemoryAgentReviewStore implements AgentReviewStore {
  private rows = new Map<string, AgentReview>();
  async create(r: Omit<AgentReview, "id">) { const x = { ...r, id: randomUUID() }; this.rows.set(x.id, x); return { ...x }; }
  async findByPair(agentId: string, reviewerId: string) { const r = [...this.rows.values()].find((x) => x.agentId === agentId && x.reviewerId === reviewerId); return r ? { ...r } : null; }
  async listVisible(agentId: string, limit: number) { return [...this.rows.values()].filter((x) => x.agentId === agentId && !x.hidden).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit).map((x) => ({ ...x })); }
  async get(id: string) { const r = this.rows.get(id); return r ? { ...r } : null; }
  async setHidden(id: string, hidden: boolean) { const r = this.rows.get(id); if (r) r.hidden = hidden; }
  async summary(agentId: string) {
    const v = [...this.rows.values()].filter((x) => x.agentId === agentId && !x.hidden);
    return { count: v.length, average: v.length ? Math.round((v.reduce((s, x) => s + x.rating, 0) / v.length) * 10) / 10 : null };
  }
}
