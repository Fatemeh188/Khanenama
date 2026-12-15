export interface Conversation {
  id: string;
  propertyId: string;
  propertyTitle: string;
  buyerId: string;
  ownerId: string;
  buyerName: string;
  ownerName: string;
  createdAt: Date;
  lastMessageAt: Date;
  lastMessagePreview: string;
  buyerUnread: number;
  ownerUnread: number;
}
export interface Message { id: string; conversationId: string; senderId: string; body: string; createdAt: Date }

export interface MessagingStore {
  findByPair(propertyId: string, buyerId: string): Promise<Conversation | null>;
  createConversation(c: Omit<Conversation, "id">): Promise<Conversation>;
  getConversation(id: string): Promise<Conversation | null>;
  listForUser(userId: string): Promise<Conversation[]>;
  addMessage(conversationId: string, senderId: string, body: string, at: Date, recipient: "buyer" | "owner"): Promise<Message>;
  listMessages(conversationId: string, limit: number): Promise<Message[]>;
  markRead(conversationId: string, side: "buyer" | "owner"): Promise<void>;
  countMessagesBy(senderId: string, since: Date): Promise<number>;
  unreadTotal(userId: string): Promise<number>;
}
