import { requirePermission } from "../rbac/permissions";
import type { User } from "../auth/types";
import { cleanText } from "../property/validation";
import { validateAgentInput } from "./validation";
import { AgentError, type AgentInput, type AgentProfile, type AgentStore, type PublicAgent } from "./types";

type Viewer = User | null | undefined;

export interface AgentDeps {
  store: AgentStore;
  /** اعطای نقش AGENT پس از تأیید (AuthStore.addRole) */
  grantAgentRole: (userId: string) => Promise<void>;
  countPublished: (ownerId: string) => Promise<number>;
  notify: (n: { userId: string; type: string; title: string; body: string; href: string | null }) => Promise<void>;
  /** ثبت در دفتر حسابرسی (بهترین‌تلاش) */
  audit?: (actor: User, action: "agent.verify" | "agent.reject", targetUserId: string, meta: Record<string, unknown>) => Promise<void>;
  now?: () => Date;
}

export class AgentApplicationService {
  private readonly now: () => Date;
  constructor(private readonly deps: AgentDeps) { this.now = deps.now ?? (() => new Date()); }

  /**
   * ثبت یا ویرایش درخواست مشاور. نقش AGENT فقط پس از تأیید ناظر داده می‌شود (کاربر خودش نمی‌تواند).
   * مشاور تأییدشده: ویرایش معرفی/محله/خدمات/سابقه بدون نیاز به تأیید مجدد؛ تغییر نام یا شماره‌ی پروانه ⇒ دوباره «در انتظار تأیید».
   */
  async apply(user: Viewer, raw: Record<string, unknown>): Promise<AgentProfile> {
    const u = this.needUser(user);
    const parsed = validateAgentInput(raw);
    if (!parsed.ok) throw new AgentError("VALIDATION", "اطلاعات ورودی معتبر نیست.", parsed.errors);
    const input = parsed.value;
    const now = this.now();
    const cur = await this.deps.store.getByUser(u.id);
    if (cur?.status === "VERIFIED") {
      const identityChanged = cur.displayName !== input.displayName || cur.licenseNo !== input.licenseNo;
      if (!identityChanged) return (await this.deps.store.update(u.id, { agency: input.agency, bio: input.bio, experienceYears: input.experienceYears, neighborhoods: input.neighborhoods, services: input.services }, now)) as AgentProfile;
      // تغییر هویت: نقش AGENT می‌ماند ولی تا تأیید مجدد در فهرست عمومی دیده نمی‌شود
    }
    return this.deps.store.upsert(u.id, input, "PENDING", now);
  }

  getMine(user: Viewer): Promise<AgentProfile | null> { return this.deps.store.getByUser(this.needUser(user).id); }

  /** فقط تعداد درخواست‌های در انتظار (برای آمار پنل مدیر) */
  async countPending(): Promise<number> { return (await this.deps.store.listByStatus("PENDING", 500)).length; }

  /** صف درخواست‌ها برای ناظر (شامل شماره‌ی پروانه) */
  async listPending(user: Viewer, limit = 100): Promise<AgentProfile[]> {
    requirePermission(this.needUser(user), "agent:verify");
    return this.deps.store.listByStatus("PENDING", Math.min(Math.max(limit, 1), 200));
  }

  /** تصمیم ناظر. ردکردن بدون توضیح پذیرفته نمی‌شود. */
  async decide(user: Viewer, userId: string, decision: unknown, rawNote?: unknown): Promise<AgentProfile> {
    const u = this.needUser(user);
    requirePermission(u, "agent:verify");
    if (decision !== "verify" && decision !== "reject") throw new AgentError("VALIDATION", "تصمیم نامعتبر است.");
    if (userId === u.id) throw new AgentError("CONFLICT", "درخواست خودتان را نمی‌توانید تأیید یا رد کنید.");
    const p = await this.deps.store.getByUser(String(userId).slice(0, 64));
    if (!p) throw new AgentError("NOT_FOUND", "درخواست پیدا نشد.");
    if (p.status !== "PENDING") throw new AgentError("CONFLICT", "این درخواست قبلاً بررسی شده است.");
    const note = cleanText(rawNote, 500) || null;
    if (decision === "reject" && !note) throw new AgentError("VALIDATION", "برای رد، توضیح لازم است.", { note: "توضیح را بنویسید." });
    const now = this.now();
    let updated: AgentProfile;
    if (decision === "verify") {
      await this.deps.grantAgentRole(p.userId);
      updated = (await this.deps.store.update(p.userId, { status: "VERIFIED", reviewNote: null, verifiedAt: now }, now)) as AgentProfile;
    } else {
      updated = (await this.deps.store.update(p.userId, { status: "REJECTED", reviewNote: note }, now)) as AgentProfile;
    }
    try { await this.deps.audit?.(u, decision === "verify" ? "agent.verify" : "agent.reject", p.userId, { note }); } catch { /* best-effort */ }
    try {
      await this.deps.notify({ userId: p.userId, type: `agent.${decision}`, title: decision === "verify" ? "درخواست مشاوری شما تأیید شد" : "درخواست مشاوری شما رد شد", body: decision === "verify" ? "اکنون پروفایل شما در فهرست مشاوران عمومی است و می‌توانید آگهی ثبت کنید." : `توضیح ناظر: ${note}. می‌توانید اصلاح و دوباره ارسال کنید.`, href: "/agent" });
    } catch { /* best-effort */ }
    return updated;
  }

  async listPublic(): Promise<PublicAgent[]> {
    const verified = await this.deps.store.listByStatus("VERIFIED", 200);
    return Promise.all(verified.map((p) => this.toPublic(p)));
  }

  async getPublic(id: string): Promise<(PublicAgent & { userId: string }) | null> {
    const p = await this.deps.store.getById(String(id).slice(0, 64));
    return p && p.status === "VERIFIED" ? { ...(await this.toPublic(p)), userId: p.userId } : null;
  }

  private async toPublic(p: AgentProfile): Promise<PublicAgent> {
    return { id: p.id, displayName: p.displayName, agency: p.agency, bio: p.bio, experienceYears: p.experienceYears, neighborhoods: p.neighborhoods, services: p.services, activeListings: await this.deps.countPublished(p.userId) };
  }

  private needUser(user: Viewer): User {
    if (!user || user.status !== "ACTIVE") throw new AgentError("UNAUTHENTICATED", "برای ادامه وارد شوید.");
    return user;
  }
}
