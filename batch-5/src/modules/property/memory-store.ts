import { randomUUID } from "node:crypto";
import type { NewProperty, Property, PropertyImage, PropertyStore, PropertyStatus } from "./types";

const clone = (p: Property): Property => ({ ...p, amenities: [...p.amenities], images: p.images.map((i) => ({ ...i })) });

/** درون‌حافظه — فقط تست/توسعه‌ی محلی. روی Serverless پایدار نیست. */
export class InMemoryPropertyStore implements PropertyStore {
  private props = new Map<string, Property>();
  private favorites = new Set<string>(); // `${userId}|${propertyId}`

  async create(data: NewProperty, now: Date) {
    const p: Property = { ...data, publishedAt: data.publishedAt ?? null, id: randomUUID(), images: [], createdAt: now, updatedAt: now };
    this.props.set(p.id, p);
    return clone(p);
  }
  async get(id: string) { const p = this.props.get(id); return p ? clone(p) : null; }
  async update(id: string, patch: Partial<Property>, now: Date) {
    const p = this.props.get(id);
    if (!p) return null;
    Object.assign(p, patch, { updatedAt: now });
    p.images.sort((a, b) => a.sortOrder - b.sortOrder);
    return clone(p);
  }
  async delete(id: string) {
    for (const k of [...this.favorites]) if (k.endsWith(`|${id}`)) this.favorites.delete(k);
    return this.props.delete(id);
  }
  async listByOwner(ownerId: string) {
    return [...this.props.values()].filter((p) => p.ownerId === ownerId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).map(clone);
  }
  async countActiveByOwner(ownerId: string) {
    return [...this.props.values()].filter((p) => p.ownerId === ownerId && p.status !== "EXPIRED").length;
  }
  async countByStatus() {
    const out = { DRAFT: 0, SUBMITTED: 0, NEEDS_INFO: 0, REJECTED: 0, PUBLISHED: 0, EXPIRED: 0 };
    for (const p of this.props.values()) out[p.status] += 1;
    return out;
  }
  async listPublished(limit: number) {
    return [...this.props.values()].filter((p) => p.status === "PUBLISHED")
      .sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0)).slice(0, limit).map(clone);
  }
  async listByStatus(status: PropertyStatus, limit: number) {
    return [...this.props.values()].filter((p) => p.status === status).sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime()).slice(0, limit).map(clone);
  }
  async addImage(img: Omit<PropertyImage, "id">) {
    const p = this.props.get(img.propertyId);
    if (!p) throw new Error("property not found");
    const rec: PropertyImage = { ...img, id: randomUUID() };
    p.images.push(rec);
    return { ...rec };
  }
  async getImage(id: string) {
    for (const p of this.props.values()) { const i = p.images.find((x) => x.id === id); if (i) return { ...i }; }
    return null;
  }
  async deleteImage(id: string) {
    for (const p of this.props.values()) {
      const idx = p.images.findIndex((x) => x.id === id);
      if (idx >= 0) { p.images.splice(idx, 1); return true; }
    }
    return false;
  }
  async toggleFavorite(userId: string, propertyId: string) {
    const k = `${userId}|${propertyId}`;
    if (this.favorites.delete(k)) return false;
    this.favorites.add(k);
    return true;
  }
  async listFavoriteIds(userId: string) {
    return [...this.favorites].filter((k) => k.startsWith(`${userId}|`)).map((k) => k.split("|")[1] as string);
  }
  async countFavoritesFor(ids: string[]) {
    const out: Record<string, number> = Object.fromEntries(ids.map((i) => [i, 0]));
    for (const k of this.favorites) { const pid = k.split("|")[1] as string; if (pid in out) out[pid] = (out[pid] ?? 0) + 1; }
    return out;
  }
  async listFavorites(userId: string) {
    const ids = await this.listFavoriteIds(userId);
    return ids.map((id) => this.props.get(id)).filter((p): p is Property => !!p && p.status === "PUBLISHED").map(clone);
  }
}

/** ذخیره‌ساز فایل در حافظه — برای تست */
export class InMemoryStorage {
  readonly files = new Map<string, { data: Buffer; contentType: string }>();
  async put(key: string, data: Buffer, contentType: string) { this.files.set(key, { data, contentType }); }
  async delete(key: string) { this.files.delete(key); }
  urlFor(key: string) { return `/test-uploads/${key}`; }
}
