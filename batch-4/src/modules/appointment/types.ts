export type AppointmentStatus = "PENDING" | "CONFIRMED" | "DECLINED" | "CANCELLED";

export const APPOINTMENT_LABEL: Record<AppointmentStatus | "EXPIRED", string> = {
  PENDING: "در انتظار تأیید مالک",
  CONFIRMED: "تأیید شده",
  DECLINED: "رد شده",
  CANCELLED: "لغو شده",
  EXPIRED: "منقضی (بدون پاسخ)",
};

export interface Appointment {
  id: string;
  propertyId: string;
  requesterId: string;
  ownerId: string;
  propertyTitle: string;
  requesterName: string | null;
  requesterPhone: string;
  startsAt: Date;
  note: string | null;
  status: AppointmentStatus;
  responseNote: string | null;
  reminderSentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type NewAppointment = Omit<Appointment, "id" | "status" | "responseNote" | "reminderSentAt" | "createdAt" | "updatedAt">;

export interface AppointmentStore {
  create(data: NewAppointment, now: Date): Promise<Appointment>;
  get(id: string): Promise<Appointment | null>;
  update(id: string, patch: Partial<Pick<Appointment, "status" | "responseNote" | "reminderSentAt">>, now: Date): Promise<Appointment | null>;
  listByRequester(userId: string): Promise<Appointment[]>;
  listByOwner(userId: string): Promise<Appointment[]>;
  /** درخواست‌های فعال (PENDING/CONFIRMED) آینده‌ی یک کاربر */
  countActiveByRequester(userId: string, now: Date): Promise<number>;
  hasActiveForPair(requesterId: string, propertyId: string, now: Date): Promise<boolean>;
  /** آیا برای این آگهی در همین لحظه بازدید «تأییدشده» وجود دارد؟ */
  /** آیا کاربر دست‌کم یک بازدید تأییدشده‌ی گذشته (شروع پیش از `before`) نزد این مالک داشته؟ */
  hasPastConfirmedVisit(requesterId: string, ownerId: string, before: Date): Promise<boolean>;
  hasConfirmedAt(propertyId: string, startsAt: Date, excludeId?: string): Promise<boolean>;
  /** تأییدشده‌هایی که تا `until` شروع می‌شوند و یادآور نگرفته‌اند */
  listDueForReminder(now: Date, until: Date): Promise<Appointment[]>;
}

export type AppointmentErrorCode = "VALIDATION" | "NOT_FOUND" | "FORBIDDEN" | "UNAUTHENTICATED" | "CONFLICT" | "LIMIT";

export class AppointmentError extends Error {
  constructor(public readonly code: AppointmentErrorCode, message: string, public readonly fields?: Record<string, string>) {
    super(message);
    this.name = "AppointmentError";
  }
}

/** نمای ارسالی به UI. موبایل درخواست‌دهنده فقط پس از تأیید برای مالک پر می‌شود. */
export interface AppointmentView {
  id: string;
  propertyId: string;
  propertyTitle: string;
  startsAt: Date;
  note: string | null;
  responseNote: string | null;
  status: AppointmentStatus | "EXPIRED";
  role: "requester" | "owner";
  requesterName: string | null;
  requesterPhone: string | null;
  canRespond: boolean;
  canCancel: boolean;
}
