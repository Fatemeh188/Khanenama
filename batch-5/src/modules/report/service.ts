import { can, requirePermission } from "../rbac/permissions";
import type { User } from "../auth/types";
import { cleanText } from "../property/validation";
import { ReportError, REPORT_REASONS, type Report, type ReportReason, type ReportStore } from "./types";

export const MAX_REPORTS_PER_DAY = 10;
type Viewer = User | null | undefined;

export interface ReportDeps {
  store: ReportStore;
  lookupProperty: (id: string) => Promise<{ id: string; title: string; ownerId: string; status: string } | null>;
  /** جمع‌کردن آگهی (PropertyService.takeDown) */
  takeDown: (moderator: User, propertyId: string, note: string) => Promise<void>;
  notify: (n: { userId: string; type: string; title: string; body: string; href: string | null }) => Promise<void>;
  /** ثبت در دفتر حسابرسی (بهترین‌تلاش) */
  audit?: (actor: User, action: "report.resolve" | "report.dismiss" | "report.take-down", reportId: string, meta: Record<string, unknown>) => Promise<void>;
  now?: () => Date;
}

export class ReportService {
  private readonly now: () => Date;
  constructor(private readonly deps: ReportDeps) { this.now = deps.now ?? (() => new Date()); }

  /** گزارش تخلف آگهی منتشرشده توسط کاربر واردشده (نه مالک) */
  async submit(user: Viewer, propertyId: string, reason: unknown, rawText?: unknown): Promise<Report> {
    const u = this.needUser(user);
    const r = REPORT_REASONS.find((x) => x === reason) as ReportReason | undefined;
    if (!r) throw new ReportError("VALIDATION", "دلیل گزارش را انتخاب کنید.", { reason: "دلیل را انتخاب کنید." });
    const text = cleanText(rawText, 500) || null;
    if (r === "OTHER" && (!text || text.length < 10)) throw new ReportError("VALIDATION", "برای «سایر» توضیح (دست‌کم ۱۰ نویسه) بنویسید.", { text: "توضیح را بنویسید." });
    const prop = await this.deps.lookupProperty(String(propertyId).slice(0, 64));
    if (!prop || prop.status !== "PUBLISHED") throw new ReportError("NOT_FOUND", "آگهی پیدا نشد.");
    if (prop.ownerId === u.id) throw new ReportError("CONFLICT", "آگهی خودتان را نمی‌توانید گزارش کنید.");
    const now = this.now();
    if (await this.deps.store.hasOpen(u.id, prop.id)) throw new ReportError("CONFLICT", "گزارش قبلی شما برای این آگهی در حال بررسی است.");
    if ((await this.deps.store.countByReporterSince(u.id, new Date(now.getTime() - 86_400_000))) >= MAX_REPORTS_PER_DAY) throw new ReportError("LIMIT", "تعداد گزارش‌های امروز شما به حد مجاز رسیده است.");
    return this.deps.store.create({ propertyId: prop.id, propertyTitle: prop.title, reporterId: u.id, reason: r, text }, now);
  }

  /** فقط تعداد گزارش‌های باز (برای آمار پنل مدیر؛ محتوا را نمی‌دهد) */
  async countOpen(): Promise<number> { return (await this.deps.store.listOpen(500)).length; }

  async listOpen(user: Viewer, limit = 100): Promise<Report[]> {
    requirePermission(this.needUser(user), "report:handle");
    return this.deps.store.listOpen(Math.min(Math.max(limit, 1), 200));
  }

  /**
   * تصمیم ناظر: «dismiss» (بی‌پایه)، «resolve» (رسیدگی‌شده بدون جمع‌کردن)، «take-down» (جمع‌کردن آگهی؛ نیازمند property:moderate).
   * توضیح برای take-down اجباری است. با جمع‌کردن، همه‌ی گزارش‌های باز همان آگهی بسته می‌شود.
   */
  async handle(user: Viewer, id: string, decision: unknown, rawNote?: unknown): Promise<Report> {
    const u = this.needUser(user);
    requirePermission(u, "report:handle");
    if (decision !== "dismiss" && decision !== "resolve" && decision !== "take-down") throw new ReportError("VALIDATION", "تصمیم نامعتبر است.");
    const rep = await this.deps.store.get(String(id).slice(0, 64));
    if (!rep) throw new ReportError("NOT_FOUND", "گزارش پیدا نشد.");
    if (rep.status !== "OPEN") throw new ReportError("CONFLICT", "این گزارش قبلاً رسیدگی شده است.");
    const note = cleanText(rawNote, 500) || null;
    const now = this.now();
    let updated: Report;
    if (decision === "take-down") {
      if (!can(u, "property:moderate")) throw new ReportError("VALIDATION", "برای جمع‌کردن آگهی دسترسی ناظر آگهی لازم است.");
      if (!note) throw new ReportError("VALIDATION", "برای جمع‌کردن آگهی، توضیح لازم است.", { note: "توضیح را بنویسید." });
      await this.deps.takeDown(u, rep.propertyId, note); // اگر آگهی دیگر منتشرشده نباشد، خطا پرتاب و گزارش باز می‌ماند
      await this.deps.store.closeOpenForProperty(rep.propertyId, "RESOLVED", u.id, note, now);
      updated = (await this.deps.store.get(rep.id)) as Report;
    } else {
      updated = (await this.deps.store.update(rep.id, { status: decision === "dismiss" ? "DISMISSED" : "RESOLVED", handledById: u.id, resolutionNote: note, handledAt: now })) as Report;
    }
    try { await this.deps.audit?.(u, decision === "dismiss" ? "report.dismiss" : decision === "resolve" ? "report.resolve" : "report.take-down", rep.id, { property: rep.propertyId, note }); } catch { /* best-effort */ }
    try {
      await this.deps.notify({ userId: rep.reporterId, type: "report.handled", title: "گزارش شما بررسی شد", body: `گزارش شما درباره‌ی «${rep.propertyTitle}» ${decision === "dismiss" ? "بی‌پایه تشخیص داده شد" : "رسیدگی شد"}. از همکاری شما سپاسگزاریم.`, href: null });
    } catch { /* best-effort */ }
    return updated;
  }

  private needUser(user: Viewer): User {
    if (!user || user.status !== "ACTIVE") throw new ReportError("UNAUTHENTICATED", "برای ادامه وارد شوید.");
    return user;
  }
}
