import { AgentReviewService } from "./service";
import { InMemoryAgentReviewStore } from "./memory-store";
import { getAppointmentService } from "../appointment/container";
import { getAgentService } from "../moderation-container";
import { isLiveData } from "../property/container";
import type { AgentReviewStore } from "./types";

const g = globalThis as unknown as { __khAgentReview?: AgentReviewService };

export async function getAgentReviewService(): Promise<AgentReviewService> {
  if (g.__khAgentReview) return g.__khAgentReview;
  const store: AgentReviewStore = isLiveData() ? new (await import("./prisma-store")).PrismaAgentReviewStore() : new InMemoryAgentReviewStore();
  const agents = await getAgentService();
  const appts = await getAppointmentService();
  return (g.__khAgentReview = new AgentReviewService({
    store,
    lookupAgent: async (id) => { const a = await agents.getPublic(id); return a ? { userId: a.userId } : null; },
    hasPastConfirmedVisit: (u, o) => appts.hasPastConfirmedVisit(u, o),
    audit: async (actor, action, id) => { const { getAuditService } = await import("../audit/container"); await (await getAuditService()).recordSafe({ actor, action, targetType: "agent-review", targetId: id, meta: {} }); },
  }));
}
