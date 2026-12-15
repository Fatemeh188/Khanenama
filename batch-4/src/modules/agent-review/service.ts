import type { AuditAction } from "../audit/types";
import type { User } from "../auth/types";
import { can } from "../rbac/permissions";
import { PropertyError } from "../property/types";
import { cleanText } from "../property/validation";
import type { AgentReview, AgentReviewStore } from "./types";

export const MAX_TEXT = 600;
/** میانگین فقط وقتی نمایش داده می‌شود که دست‌کم این‌قدر نظر باشد */
export const MIN_FOR_AVERAGE = 3;

export class AgentReviewService {
  private readonly now: () => Date;
  constructor(private readonly deps: {
    store: AgentReviewStore;
    /** مشاور تأییدشده: userId یا null */
    lookupAgent: (agentId: string) => Promise<{ userId: string } | null>;
    hasPastConfirmedVisit: (userId: string, ownerId: string) => Promise<boolean>;
    audit?: (actor: User, action: AuditAction, targetId: string) => Promise<void>;
    now?: () => Date;
  }) { this.now = deps.now ?? (() => new Date()); }

  /** آیا این کاربر اکنون می‌تواند برای این مشاور نظر بگذارد؟ (برای نمایش فرم) */
  async eligibility(user: User | null | undefined, agentId: string): Promise<"ok" | "login" | "self" | "no-visit" | "already"> {
    if (!user || user.status !== "ACTIVE") return "login";
    const a = await this.deps.lookupAgent(agentId);
    if (!a) return "no-visit";
    if (a.userId === user.id) return "self";
    if (await this.deps.store.findByPair(agentId, user.id)) return "already";
    return (await this.deps.hasPastConfirmedVisit(user.id, a.userId)) ? "ok" : "no-visit";
  }

  async submit(user: User | null | undefined, agentId: string, rawRating: unknown, rawText: unknown): Promise<AgentReview> {
    if (!user || user.status !== "ACTIVE") throw new PropertyError("UNAUTHENTICATED", "برای ثبت نظر وارد شوید.");
    const rating = typeof rawRating === "number" ? rawRating : Number(rawRating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new PropertyError("VALIDATION", "امتیاز باید عدد ۱ تا ۵ باشد.", { rating: "امتیاز را انتخاب کنید." });
    const text = cleanText(rawText, MAX_TEXT);
    const agent = await this.deps.lookupAgent(String(agentId).slice(0, 64));
    if (!agent) throw new PropertyError("NOT_FOUND", "مشاور پیدا نشد.");
    if (agent.userId === user.id) throw new PropertyError("CONFLICT", "برای خودتان نمی‌توانید نظر بگذارید.");
    if (await this.deps.store.findByPair(agentId, user.id)) throw new PropertyError("CONFLICT", "قبلاً برای این مشاور نظر ثبت کرده‌اید.");
    if (!(await this.deps.hasPastConfirmedVisit(user.id, agent.userId))) throw new PropertyError("FORBIDDEN", "ثبت نظر فقط پس از یک بازدید تأییدشده‌ی گذشته با این مشاور ممکن است.");
    return this.deps.store.create({ agentId, reviewerId: user.id, reviewerName: (user.name ?? "کاربر").slice(0, 40), rating, text, hidden: false, createdAt: this.now() });
  }

  list(agentId: string) { return this.deps.store.listVisible(String(agentId).slice(0, 64), 50); }
  summary(agentId: string) { return this.deps.store.summary(String(agentId).slice(0, 64)); }

  /** پنهان/نمایان‌سازی نظر توسط ناظر مشاورها (ثبت در AuditLog) */
  async setHidden(user: User, id: string, hidden: boolean): Promise<void> {
    if (!can(user, "agent:verify")) throw new PropertyError("NOT_FOUND", "پیدا نشد.");
    const r = await this.deps.store.get(String(id).slice(0, 64));
    if (!r) throw new PropertyError("NOT_FOUND", "نظر پیدا نشد.");
    await this.deps.store.setHidden(r.id, hidden);
    await this.deps.audit?.(user, hidden ? "agent-review.hide" : "agent-review.unhide", r.id);
  }
}
