import type { Prisma } from "@prisma/client";
import { prisma } from "../auth/prisma-store";
import type { EvaluationStore, SavedEvaluation } from "./evaluation-store";
import type { EvaluationResult, EvaluationSubject } from "./types";

const toSaved = (r: { id: string; userId: string; subject: unknown; result: unknown; createdAt: Date }): SavedEvaluation => ({ id: r.id, userId: r.userId, subject: r.subject as EvaluationSubject, result: r.result as EvaluationResult, createdAt: r.createdAt });

/** ⚠️ در این محیط ساخت، Prisma اجرا نشده؛ پس از migrate تأیید شود. */
export class PrismaEvaluationStore implements EvaluationStore {
  async create(userId: string, subject: EvaluationSubject, result: EvaluationResult, now: Date) {
    return toSaved(await prisma.priceEvaluation.create({ data: { userId, subject: subject as unknown as Prisma.InputJsonValue, result: result as unknown as Prisma.InputJsonValue, createdAt: now } }));
  }
  async listByUser(userId: string, limit: number) { return (await prisma.priceEvaluation.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: limit })).map(toSaved); }
  countByUser(userId: string) { return prisma.priceEvaluation.count({ where: { userId } }); }
  async delete(userId: string, id: string) { return (await prisma.priceEvaluation.deleteMany({ where: { id, userId } })).count === 1; }
}
