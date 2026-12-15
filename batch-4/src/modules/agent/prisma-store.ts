import { prisma } from "../auth/prisma-store";
import type { AgentInput, AgentProfile, AgentService, AgentStatus, AgentStore } from "./types";

type Row = Omit<AgentProfile, "services"> & { services: string[] };
const toProfile = (r: Row): AgentProfile => ({ ...r, services: r.services as AgentService[] });

/** ⚠️ در این محیط ساخت، Prisma اجرا نشده؛ پس از migrate تأیید شود. */
export class PrismaAgentStore implements AgentStore {
  async getByUser(userId: string) { const r = await prisma.agentProfile.findUnique({ where: { userId } }); return r ? toProfile(r) : null; }
  async getById(id: string) { const r = await prisma.agentProfile.findUnique({ where: { id } }); return r ? toProfile(r) : null; }
  async upsert(userId: string, input: AgentInput, status: AgentStatus, now: Date) {
    const data = { ...input, status, reviewNote: null, verifiedAt: null, updatedAt: now };
    return toProfile(await prisma.agentProfile.upsert({ where: { userId }, update: data, create: { userId, ...data, createdAt: now } }));
  }
  async update(userId: string, patch: Partial<Pick<AgentProfile, "status" | "reviewNote" | "verifiedAt" | "agency" | "bio" | "experienceYears" | "neighborhoods" | "services">>, now: Date) {
    try { return toProfile(await prisma.agentProfile.update({ where: { userId }, data: { ...patch, updatedAt: now } })); } catch { return null; }
  }
  async listByStatus(status: AgentStatus, limit: number) { return (await prisma.agentProfile.findMany({ where: { status }, orderBy: { updatedAt: "asc" }, take: limit })).map(toProfile); }
}
