import type { User } from "../auth/types";
import { PropertyError } from "../property/types";
import { cleanText } from "../property/validation";
import type { NotificationService } from "../notification/service";
import type { Conversation, Message, MessagingStore } from "./types";

export const MAX_BODY = 1000;
export const MAX_PER_HOUR = 30;

export interface PropertyRef { id: string; title: string; ownerId: string; status: string; ownerName?: string | null }

export class MessagingService {
  private readonly now: () => Date;
  constructor(private readonly deps: { store: MessagingStore; notifications: Pick<NotificationService, "notify">; lookupProperty: (id: string) => Promise<PropertyRef | null>; now?: () => Date }) { this.now = deps.now ?? (() => new Date()); }

  private need(u: User | null | undefined): User {
    if (!u || u.status !== "ACTIVE") throw new PropertyError("UNAUTHENTICATED", "برای ارسال پیام وارد شوید.");
    return u;
  }
  private body(raw: unknown): string {
    const b = cleanText(raw, MAX_BODY);
    if (!b) throw new PropertyError("VALIDATION", "متن پیام خالی است.");
    return b;
  }
  private async throttle(u: User) {
    if ((await this.deps.store.countMessagesBy(u.id, new Date(this.now().getTime() - 3600_000))) >= MAX_PER_HOUR) throw new PropertyError("LIMIT", "تعداد پیام‌های ارسالی در یک ساعت زیاد است. کمی بعد دوباره تلاش کنید.");
  }

  /** خریدار برای آگهی منتشرشده گفتگو را شروع می‌کند (یک گفتگو برای هر جفت آگهی/کاربر). */
  async start(user: User | null | undefined, propertyId: unknown, rawBody: unknown): Promise<Conversation> {
    const u = this.need(user);
    const body = this.body(rawBody);
    const prop = await this.deps.lookupProperty(String(propertyId).slice(0, 64));
    if (!prop || prop.status !== "PUBLISHED") throw new PropertyError("NOT_FOUND", "آگهی پیدا نشد.");
    if (prop.ownerId === u.id) throw new PropertyError("CONFLICT", "با آگهی خودتان نمی‌توانید گفتگو شروع کنید.");
    await this.throttle(u);
    const now = this.now();
    let conv = await this.deps.store.findByPair(prop.id, u.id);
    if (!conv) conv = await this.deps.store.createConversation({ propertyId: prop.id, propertyTitle: prop.title.slice(0, 120), buyerId: u.id, ownerId: prop.ownerId, buyerName: (u.name ?? "کاربر").slice(0, 60), ownerName: (prop.ownerName ?? "مالک").slice(0, 60), createdAt: now, lastMessageAt: now, lastMessagePreview: "", buyerUnread: 0, ownerUnread: 0 });
    await this.post(conv, u, body);
    return (await this.deps.store.getConversation(conv.id)) ?? conv;
  }

  async send(user: User | null | undefined, conversationId: string, rawBody: unknown): Promise<Message> {
    const u = this.need(user);
    const body = this.body(rawBody);
    const conv = await this.mine(u, conversationId);
    await this.throttle(u);
    return this.post(conv, u, body);
  }

  private async post(conv: Conversation, sender: User, body: string): Promise<Message> {
    const recipientSide = sender.id === conv.buyerId ? "owner" : "buyer";
    const recipientId = recipientSide === "owner" ? conv.ownerId : conv.buyerId;
    const wasUnread = (recipientSide === "owner" ? conv.ownerUnread : conv.buyerUnread) > 0;
    const m = await this.deps.store.addMessage(conv.id, sender.id, body, this.now(), recipientSide);
    // فقط برای اولین پیام خوانده‌نشده‌ی هر رشته اعلان می‌دهیم (ضد اسپم)
    if (!wasUnread) await this.deps.notifications.notify({ userId: recipientId, type: "message.new", title: "پیام جدید", body: `درباره‌ی «${conv.propertyTitle}»`, href: `/dashboard/messages/${conv.id}` }).catch(() => undefined);
    return m;
  }

  /** فقط شرکت‌کننده‌ها؛ برای دیگران «پیدا نشد» (ضد IDOR). */
  private async mine(u: User, id: string): Promise<Conversation> {
    const c = await this.deps.store.getConversation(String(id).slice(0, 64));
    if (!c || (c.buyerId !== u.id && c.ownerId !== u.id)) throw new PropertyError("NOT_FOUND", "گفتگو پیدا نشد.");
    return c;
  }

  async thread(user: User, id: string): Promise<{ conversation: Conversation; messages: Message[]; me: "buyer" | "owner" }> {
    const c = await this.mine(user, id);
    const me = c.buyerId === user.id ? "buyer" : "owner";
    await this.deps.store.markRead(c.id, me);
    return { conversation: c, messages: await this.deps.store.listMessages(c.id, 200), me };
  }

  list(user: User) { return this.deps.store.listForUser(user.id); }
  unreadCount(user: User) { return this.deps.store.unreadTotal(user.id); }
}
