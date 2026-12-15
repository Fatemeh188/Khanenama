import { prisma } from "../auth/prisma-store";
import type { AgentReview, AgentReviewStore } from "./types";

/** ⚠️ روی Postgres واقعی اجرا نشده. */
export class PrismaAgentReviewStore implements AgentReviewStore {
  create(r: Omit<AgentReview, "id">) { return prisma.agentReview.create({ data: r }); }
  findByPair(agentId: string, reviewerId: string) { return prisma.agentReview.findUnique({ where: { agentId_reviewerId: { agentId, reviewerId } } }); }
  listVisible(agentId: string, limit: number) { return prisma.agentReview.findMany({ where: { agentId, hidden: false }, orderBy: { createdAt: "desc" }, take: limit }); }
  get(id: string) { return prisma.agentReview.findUnique({ where: { id } }); }
  async setHidden(id: string, hidden: boolean) { await prisma.agentReview.updateMany({ where: { id }, data: { hidden } }); }
  async summary(agentId: string) {
    const a = await prisma.agentReview.aggregate({ where: { agentId, hidden: false }, _count: { _all: true }, _avg: { rating: true } });
    return { count: a._count._all, average: a._avg.rating === null ? null : Math.round(a._avg.rating * 10) / 10 };
  }
}
