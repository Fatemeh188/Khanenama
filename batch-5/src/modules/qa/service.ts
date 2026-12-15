import type { AuditAction } from "../audit/types";
import type { User } from "../auth/types";
import { requirePermission } from "../rbac/permissions";
import { PropertyError } from "../property/types";
import { cleanText } from "../property/validation";
import type { NotificationService } from "../notification/service";
import { containsContactInfo } from "./filter";
import type { Question, QuestionStore } from "./types";

export const MAX_QUESTION = 300;
export const MAX_ANSWER = 600;
export const MIN_QUESTION = 8;
export const MAX_PER_DAY = 5;
export const MAX_PENDING = 3;

export interface QaProperty { id: string; title: string; ownerId: string; status: string }

export class QaService {
  private readonly now: () => Date;
  constructor(private readonly deps: { store: QuestionStore; notifications: Pick<NotificationService, "notify">; lookupProperty: (id: string) => Promise<QaProperty | null>; audit?: (actor: User, action: AuditAction, id: string) => Promise<void>; now?: () => Date }) { this.now = deps.now ?? (() => new Date()); }

  private active(u: User | null | undefined): User {
    if (!u || u.status !== "ACTIVE") throw new PropertyError("UNAUTHENTICATED", "برای این کار وارد شوید.");
    return u;
  }

  /** پرسش جدید؛ تا تأیید ناظر عمومی نمی‌شود. */
  async ask(user: User | null | undefined, propertyId: unknown, rawText: unknown): Promise<Question> {
    const u = this.active(user);
    const text = cleanText(rawText, MAX_QUESTION);
    if (text.length < MIN_QUESTION) throw new PropertyError("VALIDATION", `پرسش خیلی کوتاه است (دست‌کم ${MIN_QUESTION} نویسه).`, { text: "پرسش را کامل‌تر بنویسید." });
    if (containsContactInfo(text)) throw new PropertyError("VALIDATION", "شماره‌ی تماس، لینک یا آیدی در پرسش مجاز نیست. برای ارتباط خصوصی از «ارسال پیام به مالک» استفاده کنید.", { text: "راه تماس ننویسید." });
    const p = await this.deps.lookupProperty(String(propertyId).slice(0, 64));
    if (!p || p.status !== "PUBLISHED") throw new PropertyError("NOT_FOUND", "آگهی پیدا نشد.");
    if (p.ownerId === u.id) throw new PropertyError("CONFLICT", "مالک نمی‌تواند به آگهی خودش پرسش بپرسد.");
    const now = this.now();
    if ((await this.deps.store.countByAskerSince(u.id, new Date(now.getTime() - 86_400_000))) >= MAX_PER_DAY) throw new PropertyError("LIMIT", "سقف پرسش‌های روزانه تمام شده است.");
    if ((await this.deps.store.countPendingByAsker(u.id)) >= MAX_PENDING) throw new PropertyError("LIMIT", "چند پرسش شما هنوز در انتظار بررسی است؛ کمی صبر کنید.");
    if (await this.deps.store.hasSameText(p.id, u.id, text)) throw new PropertyError("CONFLICT", "این پرسش را قبلاً ثبت کرده‌اید.");
    return this.deps.store.create({ propertyId: p.id, propertyTitle: p.title.slice(0, 120), ownerId: p.ownerId, askerId: u.id, askerName: (u.name ?? "کاربر").slice(0, 40), text, status: "PENDING", moderationNote: null, answer: null, answeredAt: null, createdAt: now });
  }

  listPublished(propertyId: string) { return this.deps.store.listPublishedByProperty(String(propertyId).slice(0, 64), 50); }
  listMine(user: User) { return this.deps.store.listByAsker(user.id, 50); }

  /** صف ناظر */
  async listPending(user: User): Promise<Question[]> {
    requirePermission(user, "property:moderate");
    return this.deps.store.listPending(100);
  }

  async moderate(user: User, id: string, decision: "approve" | "reject", note?: string): Promise<Question> {
    requirePermission(user, "property:moderate");
    const q = await this.deps.store.get(String(id).slice(0, 64));
    if (!q) throw new PropertyError("NOT_FOUND", "پرسش پیدا نشد.");
    if (q.status !== "PENDING") throw new PropertyError("CONFLICT", "این پرسش قبلاً بررسی شده است.");
    const n = (note ?? "").trim().slice(0, 300) || null;
    if (decision === "reject" && !n) throw new PropertyError("VALIDATION", "برای رد، توضیح لازم است.");
    const u = (await this.deps.store.update(q.id, { status: decision === "approve" ? "PUBLISHED" : "REJECTED", moderationNote: decision === "reject" ? n : null }))!;
    await this.deps.audit?.(user, `question.${decision}`, q.id);
    const notify = (userId: string, title: string, body: string, href: string) => this.deps.notifications.notify({ userId, type: "question.update", title, body, href }).catch(() => undefined);
    if (decision === "approve") await notify(q.ownerId, "پرسش تازه درباره‌ی آگهی شما", q.text.slice(0, 100), `/properties/${q.propertyId}#qa`);
    else await notify(q.askerId, "پرسش شما منتشر نشد", n ?? "", `/properties/${q.propertyId}`);
    return u;
  }

  /** پاسخ مالک به پرسشِ منتشرشده؛ مالک می‌تواند پاسخ را ویرایش کند. */
  async answer(user: User | null | undefined, id: string, rawText: unknown): Promise<Question> {
    const u = this.active(user);
    const q = await this.deps.store.get(String(id).slice(0, 64));
    if (!q || q.ownerId !== u.id || q.status !== "PUBLISHED") throw new PropertyError("NOT_FOUND", "پرسش پیدا نشد.");
    const text = cleanText(rawText, MAX_ANSWER);
    if (!text) throw new PropertyError("VALIDATION", "متن پاسخ خالی است.");
    if (containsContactInfo(text)) throw new PropertyError("VALIDATION", "شماره‌ی تماس، لینک یا آیدی در پاسخ عمومی مجاز نیست.");
    const first = q.answer === null;
    const r = (await this.deps.store.update(q.id, { answer: text, answeredAt: this.now() }))!;
    if (first) await this.deps.notifications.notify({ userId: q.askerId, type: "question.update", title: "پرسش شما پاسخ داده شد", body: text.slice(0, 100), href: `/properties/${q.propertyId}#qa` }).catch(() => undefined);
    return r;
  }
}
