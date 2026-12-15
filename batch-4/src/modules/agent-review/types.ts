export interface AgentReview {
  id: string;
  agentId: string;
  reviewerId: string;
  reviewerName: string;
  rating: number;
  text: string;
  hidden: boolean;
  createdAt: Date;
}
export interface AgentReviewStore {
  create(r: Omit<AgentReview, "id">): Promise<AgentReview>;
  findByPair(agentId: string, reviewerId: string): Promise<AgentReview | null>;
  listVisible(agentId: string, limit: number): Promise<AgentReview[]>;
  get(id: string): Promise<AgentReview | null>;
  setHidden(id: string, hidden: boolean): Promise<void>;
  /** فقط نظرهای نمایان */
  summary(agentId: string): Promise<{ count: number; average: number | null }>;
}
