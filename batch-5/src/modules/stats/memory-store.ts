import type { StatsStore } from "./types";

export class InMemoryStatsStore implements StatsStore {
  private m = new Map<string, Map<string, number>>(); // propertyId → day → views
  async increment(propertyId: string, day: string) {
    const d = this.m.get(propertyId) ?? new Map<string, number>();
    d.set(day, (d.get(day) ?? 0) + 1);
    this.m.set(propertyId, d);
  }
  async series(propertyId: string, fromDay: string, toDay: string) {
    return [...(this.m.get(propertyId) ?? [])].filter(([d]) => d >= fromDay && d <= toDay).map(([day, views]) => ({ day, views })).sort((a, b) => (a.day < b.day ? -1 : 1));
  }
  async sumSince(ids: string[], fromDay: string) {
    return Object.fromEntries(ids.map((id) => [id, [...(this.m.get(id) ?? [])].filter(([d]) => d >= fromDay).reduce((s, [, v]) => s + v, 0)]));
  }
  async totals(ids: string[]) {
    return Object.fromEntries(ids.map((id) => [id, [...(this.m.get(id)?.values() ?? [])].reduce((s, v) => s + v, 0)]));
  }
}
