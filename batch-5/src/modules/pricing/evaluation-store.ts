import { randomUUID } from "node:crypto";
import type { EvaluationResult, EvaluationSubject } from "./types";

export interface SavedEvaluation { id: string; userId: string; subject: EvaluationSubject; result: EvaluationResult; createdAt: Date }

export interface EvaluationStore {
  create(userId: string, subject: EvaluationSubject, result: EvaluationResult, now: Date): Promise<SavedEvaluation>;
  listByUser(userId: string, limit: number): Promise<SavedEvaluation[]>;
  countByUser(userId: string): Promise<number>;
  /** فقط اگر متعلق به همین کاربر باشد (ضد IDOR) */
  delete(userId: string, id: string): Promise<boolean>;
}

export class InMemoryEvaluationStore implements EvaluationStore {
  private rows: SavedEvaluation[] = [];
  async create(userId: string, subject: EvaluationSubject, result: EvaluationResult, now: Date) {
    const row = { id: randomUUID(), userId, subject, result, createdAt: now };
    this.rows.push(row);
    return { ...row };
  }
  async listByUser(userId: string, limit: number) { return this.rows.filter((r) => r.userId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit).map((r) => ({ ...r })); }
  async countByUser(userId: string) { return this.rows.filter((r) => r.userId === userId).length; }
  async delete(userId: string, id: string) {
    const i = this.rows.findIndex((r) => r.id === id && r.userId === userId);
    if (i < 0) return false;
    this.rows.splice(i, 1);
    return true;
  }
}
