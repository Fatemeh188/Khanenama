import { MessagingService } from "./service";
import { InMemoryMessagingStore } from "./memory-store";
import { getNotificationService } from "../appointment/container";
import { getPropertyService, isLiveData } from "../property/container";
import type { MessagingStore } from "./types";

const g = globalThis as unknown as { __khMsg?: MessagingService };

export const messagingEnabled = () => isLiveData();

export async function getMessagingService(): Promise<MessagingService> {
  if (g.__khMsg) return g.__khMsg;
  const store: MessagingStore = isLiveData() ? new (await import("./prisma-store")).PrismaMessagingStore() : new InMemoryMessagingStore();
  const props = await getPropertyService();
  return (g.__khMsg = new MessagingService({ store, notifications: await getNotificationService(), lookupProperty: (id) => props.getRef(id) }));
}
