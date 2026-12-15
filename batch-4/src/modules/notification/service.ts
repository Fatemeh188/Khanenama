import type { NewNotification, Notification, NotificationStore } from "./types";

const clip = (s: string, n: number) => s.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n);

export class NotificationService {
  constructor(private readonly store: NotificationStore, private readonly now: () => Date = () => new Date(), private readonly afterNotify?: (n: NewNotification) => Promise<void>) {}

  /** اعلان داخلی. href فقط مسیر داخلی پذیرفته می‌شود. شکست اعلان نباید عملیات اصلی را خراب کند. */
  async notify(n: NewNotification): Promise<void> {
    const href = n.href && n.href.startsWith("/") && !n.href.startsWith("//") ? n.href.slice(0, 200) : null;
    const clean = { ...n, title: clip(n.title, 120), body: clip(n.body, 400), href };
    try { await this.store.create(clean, this.now()); } catch { return; /* best-effort */ }
    try { await this.afterNotify?.(clean); } catch { /* مثلاً پیامک؛ هرگز اصل عملیات را خراب نمی‌کند */ }
  }
  list(userId: string, limit = 50): Promise<Notification[]> { return this.store.listByUser(userId, Math.min(Math.max(limit, 1), 100)); }
  unreadCount(userId: string) { return this.store.countUnread(userId); }
  markRead(userId: string, id: string) { return this.store.markRead(userId, id, this.now()); }
  markAllRead(userId: string) { return this.store.markAllRead(userId, this.now()); }
}
