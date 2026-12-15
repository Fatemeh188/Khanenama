import { prisma } from "../auth/prisma-store";
import type { Conversation, Message, MessagingStore } from "./types";

/** ⚠️ در محیط ساخت روی Postgres اجرا نشده؛ پس از db push تأیید شود. */
export class PrismaMessagingStore implements MessagingStore {
  findByPair(propertyId: string, buyerId: string) { return prisma.conversation.findUnique({ where: { propertyId_buyerId: { propertyId, buyerId } } }); }
  createConversation(c: Omit<Conversation, "id">) { return prisma.conversation.create({ data: c }); }
  getConversation(id: string) { return prisma.conversation.findUnique({ where: { id } }); }
  listForUser(userId: string) { return prisma.conversation.findMany({ where: { OR: [{ buyerId: userId }, { ownerId: userId }] }, orderBy: { lastMessageAt: "desc" }, take: 200 }); }
  async addMessage(conversationId: string, senderId: string, body: string, at: Date, recipient: "buyer" | "owner") {
    const [m] = await prisma.$transaction([
      prisma.message.create({ data: { conversationId, senderId, body, createdAt: at } }),
      prisma.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: at, lastMessagePreview: body.slice(0, 80), ...(recipient === "buyer" ? { buyerUnread: { increment: 1 } } : { ownerUnread: { increment: 1 } }) } }),
    ]);
    return m;
  }
  async listMessages(conversationId: string, limit: number): Promise<Message[]> { return (await prisma.message.findMany({ where: { conversationId }, orderBy: { createdAt: "desc" }, take: limit })).reverse(); }
  async markRead(conversationId: string, side: "buyer" | "owner") { await prisma.conversation.update({ where: { id: conversationId }, data: side === "buyer" ? { buyerUnread: 0 } : { ownerUnread: 0 } }); }
  countMessagesBy(senderId: string, since: Date) { return prisma.message.count({ where: { senderId, createdAt: { gte: since } } }); }
  async unreadTotal(userId: string) {
    const [a, b] = await Promise.all([prisma.conversation.aggregate({ where: { buyerId: userId }, _sum: { buyerUnread: true } }), prisma.conversation.aggregate({ where: { ownerId: userId }, _sum: { ownerUnread: true } })]);
    return (a._sum.buyerUnread ?? 0) + (b._sum.ownerUnread ?? 0);
  }
}
