import type { QuestionStatus as PrismaStatus } from "@prisma/client";
import { prisma } from "../auth/prisma-store";
import type { Question, QuestionStore } from "./types";

/** ⚠️ روی Postgres واقعی اجرا نشده. */
export class PrismaQuestionStore implements QuestionStore {
  create(q: Omit<Question, "id">) { return prisma.question.create({ data: q }); }
  get(id: string) { return prisma.question.findUnique({ where: { id } }); }
  async update(id: string, patch: Partial<Pick<Question, "status" | "moderationNote" | "answer" | "answeredAt">>) { try { return await prisma.question.update({ where: { id }, data: patch }); } catch { return null; } }
  listPublishedByProperty(propertyId: string, limit: number) { return prisma.question.findMany({ where: { propertyId, status: "PUBLISHED" as PrismaStatus }, orderBy: { createdAt: "desc" }, take: limit }); }
  listPending(limit: number) { return prisma.question.findMany({ where: { status: "PENDING" as PrismaStatus }, orderBy: { createdAt: "asc" }, take: limit }); }
  listByAsker(askerId: string, limit: number) { return prisma.question.findMany({ where: { askerId }, orderBy: { createdAt: "desc" }, take: limit }); }
  countByAskerSince(askerId: string, since: Date) { return prisma.question.count({ where: { askerId, createdAt: { gte: since } } }); }
  countPendingByAsker(askerId: string) { return prisma.question.count({ where: { askerId, status: "PENDING" as PrismaStatus } }); }
  async hasSameText(propertyId: string, askerId: string, text: string) { return (await prisma.question.count({ where: { propertyId, askerId, text } })) > 0; }
}
