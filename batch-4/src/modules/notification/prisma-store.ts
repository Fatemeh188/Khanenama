import { prisma } from "../auth/prisma-store";
import type { NewNotification, Notification, NotificationStore } from "./types";

/** ⚠️ در این محیط ساخت، Prisma اجرا نشده؛ پس از migrate تأیید شود. */
export class PrismaNotificationStore implements NotificationStore {
  create(n: NewNotification, now: Date): Promise<Notification> { return prisma.notification.create({ data: { ...n, createdAt: now } }); }
  listByUser(userId: string, limit: number): Promise<Notification[]> { return prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: limit }); }
  countUnread(userId: string) { return prisma.notification.count({ where: { userId, readAt: null } }); }
  async markRead(userId: string, id: string, now: Date) {
    const exists = await prisma.notification.count({ where: { id, userId } });
    if (!exists) return false;
    await prisma.notification.updateMany({ where: { id, userId, readAt: null }, data: { readAt: now } });
    return true;
  }
  async markAllRead(userId: string, now: Date) { return (await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: now } })).count; }
}
