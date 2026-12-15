import { getAuth } from "../auth/container";
import { getAuditService } from "../audit/container";
import { getPropertyService } from "../property/container";
import { getAgentService, getReportService } from "../moderation-container";
import { AdminService } from "./service";

const g = globalThis as unknown as { __khAdmin?: AdminService };

export async function getAdminService(): Promise<AdminService> {
  if (g.__khAdmin) return g.__khAdmin;
  const props = await getPropertyService();
  return (g.__khAdmin = new AdminService({
    auth: (await getAuth()).store,
    audit: await getAuditService(),
    stats: async () => ({
      properties: await props.countByStatus(),
      openReports: await (await getReportService()).countOpen(),
      pendingAgents: await (await getAgentService()).countPending(),
    }),
  }));
}
