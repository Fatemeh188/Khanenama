import { randomUUID } from "node:crypto";
import type { NewNotification, Notification, NotificationStore } from "./types";

export class InMemoryNotificationStore implements NotificationStore {
  private items: Notification[] = [];
  async create(n: NewNotification, now: Date) {
    const row: Notification = { id: randomUUID(), ...n, readAt: null, createdAt: now };
    this.items.push(row);
    return { ...row };
  }
  async listByUser(userId: string, limit: number) {
    return this.items.filter((i) => i.userId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit).map((i) => ({ ...i }));
  }
  async countUnread(userId: string) { return this.items.filter((i) => i.userId === userId && !i.readAt).length; }
  async markRead(userId: string, id: string, now: Date) {
    const i = this.items.find((x) => x.id === id && x.userId === userId);
    if (!i) return false;
    if (!i.readAt) i.readAt = now;
    return true;
  }
  async markAllRead(userId: string, now: Date) {
    let n = 0;
    for (const i of this.items) if (i.userId === userId && !i.readAt) { i.readAt = now; n++; }
    return n;
  }
}
