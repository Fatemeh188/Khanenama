import { randomUUID } from "node:crypto";
import type { Conversation, Message, MessagingStore } from "./types";

export class InMemoryMessagingStore implements MessagingStore {
  private convs = new Map<string, Conversation>();
  private msgs: Message[] = [];
  async findByPair(propertyId: string, buyerId: string) { return [...this.convs.values()].find((c) => c.propertyId === propertyId && c.buyerId === buyerId) ?? null; }
  async createConversation(c: Omit<Conversation, "id">) { const r = { ...c, id: randomUUID() }; this.convs.set(r.id, r); return { ...r }; }
  async getConversation(id: string) { const c = this.convs.get(id); return c ? { ...c } : null; }
  async listForUser(userId: string) { return [...this.convs.values()].filter((c) => c.buyerId === userId || c.ownerId === userId).sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime()).map((c) => ({ ...c })); }
  async addMessage(conversationId: string, senderId: string, body: string, at: Date, recipient: "buyer" | "owner") {
    const c = this.convs.get(conversationId); if (!c) throw new Error("no conversation");
    const m = { id: randomUUID(), conversationId, senderId, body, createdAt: at };
    this.msgs.push(m);
    c.lastMessageAt = at; c.lastMessagePreview = body.slice(0, 80);
    if (recipient === "buyer") c.buyerUnread++; else c.ownerUnread++;
    return { ...m };
  }
  async listMessages(conversationId: string, limit: number) { return this.msgs.filter((m) => m.conversationId === conversationId).slice(-limit).map((m) => ({ ...m })); }
  async markRead(conversationId: string, side: "buyer" | "owner") { const c = this.convs.get(conversationId); if (c) { if (side === "buyer") c.buyerUnread = 0; else c.ownerUnread = 0; } }
  async countMessagesBy(senderId: string, since: Date) { return this.msgs.filter((m) => m.senderId === senderId && m.createdAt >= since).length; }
  async unreadTotal(userId: string) { return [...this.convs.values()].reduce((n, c) => n + (c.buyerId === userId ? c.buyerUnread : 0) + (c.ownerId === userId ? c.ownerUnread : 0), 0); }
}
