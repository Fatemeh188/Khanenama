import { randomUUID } from "node:crypto";
import type { Question, QuestionStore } from "./types";

export class InMemoryQuestionStore implements QuestionStore {
  private rows = new Map<string, Question>();
  async create(q: Omit<Question, "id">) { const r = { ...q, id: randomUUID() }; this.rows.set(r.id, r); return { ...r }; }
  async get(id: string) { const r = this.rows.get(id); return r ? { ...r } : null; }
  async update(id: string, patch: Partial<Question>) { const r = this.rows.get(id); if (!r) return null; Object.assign(r, patch); return { ...r }; }
  async listPublishedByProperty(propertyId: string, limit: number) { return [...this.rows.values()].filter((r) => r.propertyId === propertyId && r.status === "PUBLISHED").sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit).map((r) => ({ ...r })); }
  async listPending(limit: number) { return [...this.rows.values()].filter((r) => r.status === "PENDING").sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).slice(0, limit).map((r) => ({ ...r })); }
  async listByAsker(askerId: string, limit: number) { return [...this.rows.values()].filter((r) => r.askerId === askerId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit).map((r) => ({ ...r })); }
  async countByAskerSince(askerId: string, since: Date) { return [...this.rows.values()].filter((r) => r.askerId === askerId && r.createdAt >= since).length; }
  async countPendingByAsker(askerId: string) { return [...this.rows.values()].filter((r) => r.askerId === askerId && r.status === "PENDING").length; }
  async hasSameText(propertyId: string, askerId: string, text: string) { return [...this.rows.values()].some((r) => r.propertyId === propertyId && r.askerId === askerId && r.text === text); }
}
