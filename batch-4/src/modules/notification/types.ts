export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  /** مسیر داخلی سایت (همیشه با «/» شروع می‌شود) */
  href: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export type NewNotification = Pick<Notification, "userId" | "type" | "title" | "body" | "href">;

export interface NotificationStore {
  create(n: NewNotification, now: Date): Promise<Notification>;
  listByUser(userId: string, limit: number): Promise<Notification[]>;
  countUnread(userId: string): Promise<number>;
  /** فقط اگر متعلق به همین کاربر باشد (ضد IDOR) */
  markRead(userId: string, id: string, now: Date): Promise<boolean>;
  markAllRead(userId: string, now: Date): Promise<number>;
}
