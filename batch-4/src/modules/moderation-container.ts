import { getAuth } from "./auth/container";
import { getPropertyService, isLiveData } from "./property/container";
import { getNotificationService } from "./appointment/container";
import { ReportService } from "./report/service";
import { InMemoryReportStore } from "./report/memory-store";
import { getAuditService } from "./audit/container";
import { AgentApplicationService } from "./agent/service";
import { InMemoryAgentStore } from "./agent/memory-store";

const g = globalThis as unknown as { __khReport?: ReportService; __khAgent?: AgentApplicationService };

export async function getReportService(): Promise<ReportService> {
  if (g.__khReport) return g.__khReport;
  const props = await getPropertyService();
  const notifications = await getNotificationService();
  const store = isLiveData() ? new (await import("./report/prisma-store")).PrismaReportStore() : new InMemoryReportStore();
  return (g.__khReport = new ReportService({
    store,
    lookupProperty: (id) => props.getRef(id),
    takeDown: async (mod, id, note) => { await props.takeDown(mod, id, note); },
    notify: (n) => notifications.notify(n),
    audit: async (actor, action, id, meta) => { await (await getAuditService()).recordSafe({ actor, action, targetType: "report", targetId: id, meta }); },
  }));
}

export async function getAgentService(): Promise<AgentApplicationService> {
  if (g.__khAgent) return g.__khAgent;
  const props = await getPropertyService();
  const notifications = await getNotificationService();
  const auth = await getAuth();
  const store = isLiveData() ? new (await import("./agent/prisma-store")).PrismaAgentStore() : new InMemoryAgentStore();
  return (g.__khAgent = new AgentApplicationService({
    store,
    grantAgentRole: async (userId) => { await auth.service.grantRole(userId, "AGENT"); },
    countPublished: async (ownerId) => (await props.listPublishedByOwner(ownerId, 500)).length,
    notify: (n) => notifications.notify(n),
    audit: async (actor, action, userId, meta) => { await (await getAuditService()).recordSafe({ actor, action, targetType: "agent", targetId: userId, meta }); },
  }));
}
