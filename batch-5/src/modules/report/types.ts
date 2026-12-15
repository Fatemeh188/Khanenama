export type ReportReason = "SPAM" | "FAKE" | "WRONG_INFO" | "SOLD" | "INAPPROPRIATE" | "OTHER";
export const REPORT_REASON_LABEL: Record<ReportReason, string> = {
  SPAM: "تبلیغ یا اسپم", FAKE: "آگهی جعلی یا کلاهبرداری", WRONG_INFO: "اطلاعات نادرست", SOLD: "ملک فروخته/اجاره‌رفته است", INAPPROPRIATE: "محتوای نامناسب", OTHER: "سایر",
};
export const REPORT_REASONS = Object.keys(REPORT_REASON_LABEL) as ReportReason[];

export type ReportStatus = "OPEN" | "RESOLVED" | "DISMISSED";
export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = { OPEN: "باز", RESOLVED: "رسیدگی‌شده", DISMISSED: "ردشده" };

export interface Report {
  id: string;
  propertyId: string;
  propertyTitle: string;
  reporterId: string;
  reason: ReportReason;
  text: string | null;
  status: ReportStatus;
  handledById: string | null;
  resolutionNote: string | null;
  createdAt: Date;
  handledAt: Date | null;
}
export type NewReport = Pick<Report, "propertyId" | "propertyTitle" | "reporterId" | "reason" | "text">;

export interface ReportStore {
  create(data: NewReport, now: Date): Promise<Report>;
  get(id: string): Promise<Report | null>;
  hasOpen(reporterId: string, propertyId: string): Promise<boolean>;
  countByReporterSince(reporterId: string, since: Date): Promise<number>;
  listOpen(limit: number): Promise<Report[]>;
  update(id: string, patch: Partial<Pick<Report, "status" | "handledById" | "resolutionNote" | "handledAt">>): Promise<Report | null>;
  /** همه‌ی گزارش‌های باز یک آگهی را می‌بندد؛ تعداد را برمی‌گرداند */
  closeOpenForProperty(propertyId: string, status: ReportStatus, handledById: string, note: string | null, now: Date): Promise<number>;
}

export type ReportErrorCode = "VALIDATION" | "NOT_FOUND" | "UNAUTHENTICATED" | "CONFLICT" | "LIMIT";
export class ReportError extends Error {
  constructor(public readonly code: ReportErrorCode, message: string, public readonly fields?: Record<string, string>) { super(message); this.name = "ReportError"; }
}
