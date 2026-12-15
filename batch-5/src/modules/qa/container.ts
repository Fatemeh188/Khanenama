import { QaService } from "./service";
import { InMemoryQuestionStore } from "./memory-store";
import { getNotificationService } from "../appointment/container";
import { getPropertyService, isLiveData } from "../property/container";
import type { QuestionStore } from "./types";

const g = globalThis as unknown as { __khQa?: QaService };

export async function getQaService(): Promise<QaService> {
  if (g.__khQa) return g.__khQa;
  const store: QuestionStore = isLiveData() ? new (await import("./prisma-store")).PrismaQuestionStore() : new InMemoryQuestionStore();
  const props = await getPropertyService();
  return (g.__khQa = new QaService({
    store, notifications: await getNotificationService(), lookupProperty: (id) => props.getRef(id),
    audit: async (actor, action, id) => { const { getAuditService } = await import("../audit/container"); await (await getAuditService()).recordSafe({ actor, action, targetType: "question", targetId: id, meta: {} }); },
  }));
}
