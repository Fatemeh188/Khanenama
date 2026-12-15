import { randomUUID } from "node:crypto";
import type { SavedSearch, SavedSearchStore } from "./types";

const clone = (s: SavedSearch): SavedSearch => ({ ...s, filters: { ...s.filters, transactions: [...s.filters.transactions], amenities: [...s.filters.amenities] } });

export class InMemorySavedSearchStore implements SavedSearchStore {
  private rows = new Map<string, SavedSearch>();
  async create(s: Omit<SavedSearch, "id">) { const r = { ...s, id: randomUUID() }; this.rows.set(r.id, r); return clone(r); }
  async listByUser(userId: string) { return [...this.rows.values()].filter((r) => r.userId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).map(clone); }
  async countByUser(userId: string) { return [...this.rows.values()].filter((r) => r.userId === userId).length; }
  async delete(userId: string, id: string) { const r = this.rows.get(id); if (!r || r.userId !== userId) return false; return this.rows.delete(id); }
  async listAll(limit: number) { return [...this.rows.values()].slice(0, limit).map(clone); }
  async markChecked(ids: string[], at: Date) { for (const id of ids) { const r = this.rows.get(id); if (r) r.lastCheckedAt = at; } }
}
