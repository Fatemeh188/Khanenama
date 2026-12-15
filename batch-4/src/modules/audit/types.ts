export type AuditAction =
  | "property.approve" | "property.reject" | "property.needs-info" | "property.take-down"
  | "agent.verify" | "agent.reject"
  | "report.resolve" | "report.dismiss" | "report.take-down"
  | "user.suspend" | "user.reactivate"
  | "role.grant" | "role.revoke"
  | "property.verify" | "property.unverify"
  | "agent-review.hide" | "agent-review.unhide"
  | "question.approve" | "question.reject";

export const AUDIT_ACTIONS: AuditAction[] = [
  "property.approve", "property.reject", "property.needs-info", "property.take-down", "agent.verify", "agent.reject",
  "report.resolve", "report.dismiss", "report.take-down", "user.suspend", "user.reactivate", "role.grant", "role.revoke",
  "property.verify", "property.unverify", "agent-review.hide", "agent-review.unhide", "question.approve", "question.reject",
];

export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
  "property.approve": "انتشار آگهی", "property.reject": "رد آگهی", "property.needs-info": "درخواست اصلاح آگهی", "property.take-down": "جمع‌کردن آگهی",
  "agent.verify": "تأیید مشاور", "agent.reject": "رد مشاور",
  "report.resolve": "رسیدگی به گزارش", "report.dismiss": "رد گزارش", "report.take-down": "جمع‌کردن آگهی از گزارش",
  "user.suspend": "تعلیق کاربر", "user.reactivate": "فعال‌سازی کاربر", "role.grant": "اعطای نقش", "role.revoke": "سلب نقش",
  "property.verify": "تأیید اصالت آگهی", "property.unverify": "لغو تأیید اصالت آگهی",
  "agent-review.hide": "پنهان‌کردن نظر مشاور", "agent-review.unhide": "نمایش دوباره‌ی نظر مشاور",
  "question.approve": "تأیید پرسش", "question.reject": "رد پرسش",
};

export type AuditMetaValue = string | number | boolean | null;

export interface AuditEntry {
  id: string;
  /** شناسه‌ی عامل (بدون کلید خارجی تا با حذف کاربر، سابقه بماند) */
  actorId: string;
  /** نقش‌های عامل در لحظه‌ی اقدام */
  actorRoles: string;
  action: AuditAction;
  targetType: "property" | "agent" | "report" | "user" | "agent-review" | "question";
  targetId: string;
  /** فقط مقادیر ساده و کوتاه؛ هرگز شماره‌ی موبایل/توکن/کد (پاک‌سازی خودکار) */
  meta: Record<string, AuditMetaValue>;
  createdAt: Date;
}

export type NewAuditEntry = Pick<AuditEntry, "actorId" | "actorRoles" | "action" | "targetType" | "targetId" | "meta">;

export interface AuditFilter { action?: AuditAction; actorId?: string; targetId?: string }

/** قرارداد عمداً فقط «افزودن» و «خواندن» دارد؛ ویرایش یا حذف سابقه وجود ندارد. */
export interface AuditStore {
  append(entry: NewAuditEntry, now: Date): Promise<AuditEntry>;
  list(filter: AuditFilter, limit: number, offset: number): Promise<{ items: AuditEntry[]; total: number }>;
}
