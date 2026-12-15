export type QuestionStatus = "PENDING" | "PUBLISHED" | "REJECTED";
export interface Question {
  id: string;
  propertyId: string;
  propertyTitle: string;
  ownerId: string;
  askerId: string;
  askerName: string;
  text: string;
  status: QuestionStatus;
  moderationNote: string | null;
  answer: string | null;
  answeredAt: Date | null;
  createdAt: Date;
}
export interface QuestionStore {
  create(q: Omit<Question, "id">): Promise<Question>;
  get(id: string): Promise<Question | null>;
  update(id: string, patch: Partial<Pick<Question, "status" | "moderationNote" | "answer" | "answeredAt">>): Promise<Question | null>;
  listPublishedByProperty(propertyId: string, limit: number): Promise<Question[]>;
  listPending(limit: number): Promise<Question[]>;
  listByAsker(askerId: string, limit: number): Promise<Question[]>;
  /** برای ضد اسپم */
  countByAskerSince(askerId: string, since: Date): Promise<number>;
  countPendingByAsker(askerId: string): Promise<number>;
  hasSameText(propertyId: string, askerId: string, text: string): Promise<boolean>;
}
