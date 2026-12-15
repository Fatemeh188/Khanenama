export interface Verification { propertyId: string; verifiedById: string; verifiedAt: Date }
export interface VerificationStore {
  set(v: Verification): Promise<void>;
  clear(propertyId: string): Promise<void>;
  /** زیرمجموعه‌ی شناسه‌هایی که تأیید شده‌اند */
  verifiedAmong(propertyIds: string[]): Promise<Set<string>>;
}
export class InMemoryVerificationStore implements VerificationStore {
  private m = new Map<string, Verification>();
  async set(v: Verification) { this.m.set(v.propertyId, { ...v }); }
  async clear(id: string) { this.m.delete(id); }
  async verifiedAmong(ids: string[]) { return new Set(ids.filter((i) => this.m.has(i))); }
}
