import { can, requirePermission } from "../rbac/permissions";
import type { User } from "../auth/types";
import type { NotificationService } from "../notification/service";
import { formatJalali } from "../../lib/date/jalali";
import { cleanText } from "../property/validation";
import { checkSlot } from "./slots";
import { AppointmentError, type Appointment, type AppointmentStore, type AppointmentView } from "./types";

export const MAX_ACTIVE_PER_USER = 3;
export const REMINDER_HORIZON_MS = 24 * 3600_000;

export interface PropertyRef { id: string; title: string; ownerId: string; status: string }

export interface AppointmentDeps {
  store: AppointmentStore;
  notifications: NotificationService;
  /** جستجوی آگهی (تزریق‌شده تا ماژول مستقل و قابل تست بماند) */
  lookupProperty: (id: string) => Promise<PropertyRef | null>;
  now?: () => Date;
}

type Viewer = User | null | undefined;
const when = (d: Date) => formatJalali(d, { style: "weekday", time: true });

export class AppointmentService {
  private readonly now: () => Date;
  constructor(private readonly deps: AppointmentDeps) { this.now = deps.now ?? (() => new Date()); }

  /** برای شرط ثبت نظر: بازدید تأییدشده‌ای که زمانش گذشته است (اثبات انجام بازدید نیست، فقط تأیید مالک و گذشت زمان). */
  hasPastConfirmedVisit(userId: string, ownerId: string): Promise<boolean> { return this.deps.store.hasPastConfirmedVisit(userId, ownerId, this.now()); }

  /** درخواست بازدید برای یک آگهی «منتشرشده» */
  async request(user: Viewer, propertyId: string, startsAt: unknown, rawNote?: unknown): Promise<Appointment> {
    const u = this.needUser(user);
    requirePermission(u, "appointment:request");
    const now = this.now();
    const prop = await this.deps.lookupProperty(String(propertyId).slice(0, 64));
    if (!prop || prop.status !== "PUBLISHED") throw new AppointmentError("NOT_FOUND", "آگهی پیدا نشد.");
    if (prop.ownerId === u.id) throw new AppointmentError("CONFLICT", "برای آگهی خودتان نمی‌توانید بازدید رزرو کنید.");
    const slot = checkSlot(startsAt, now);
    if (!slot.ok) throw new AppointmentError("VALIDATION", slot.error, { startsAt: slot.error });
    const note = cleanText(rawNote, 300) || null;
    if (await this.deps.store.hasActiveForPair(u.id, prop.id, now)) throw new AppointmentError("CONFLICT", "برای این آگهی یک درخواست فعال دارید.");
    if ((await this.deps.store.countActiveByRequester(u.id, now)) >= MAX_ACTIVE_PER_USER) throw new AppointmentError("LIMIT", `حداکثر ${MAX_ACTIVE_PER_USER} درخواست بازدید فعال مجاز است.`);
    if (await this.deps.store.hasConfirmedAt(prop.id, slot.date)) throw new AppointmentError("CONFLICT", "این زمان قبلاً برای ملک رزرو شده است. زمان دیگری انتخاب کنید.");
    const a = await this.deps.store.create({ propertyId: prop.id, requesterId: u.id, ownerId: prop.ownerId, propertyTitle: prop.title, requesterName: u.name, requesterPhone: u.phone, startsAt: slot.date, note }, now);
    await this.deps.notifications.notify({ userId: prop.ownerId, type: "appointment.requested", title: "درخواست بازدید جدید", body: `برای «${prop.title}» در ${when(slot.date)} درخواست بازدید ثبت شد.`, href: "/dashboard/appointments" });
    return a;
  }

  /** پاسخ مالک: تأیید یا رد. فقط مالک همان آگهی؛ دیگران «پیدا نشد». */
  async respond(user: Viewer, id: string, decision: unknown, rawNote?: unknown): Promise<Appointment> {
    const u = this.needUser(user);
    const a = await this.mustOwn(u, id);
    requirePermission(u, "appointment:manage-own");
    if (decision !== "confirm" && decision !== "decline") throw new AppointmentError("VALIDATION", "تصمیم نامعتبر است.");
    const now = this.now();
    if (a.status !== "PENDING") throw new AppointmentError("CONFLICT", "این درخواست قبلاً پاسخ داده یا لغو شده است.");
    if (a.startsAt.getTime() <= now.getTime()) throw new AppointmentError("CONFLICT", "زمان این درخواست گذشته است.");
    const note = cleanText(rawNote, 300) || null;
    if (decision === "confirm") {
      if (await this.deps.store.hasConfirmedAt(a.propertyId, a.startsAt, a.id)) throw new AppointmentError("CONFLICT", "در این زمان بازدید دیگری تأیید شده است.");
    }
    const updated = (await this.deps.store.update(a.id, { status: decision === "confirm" ? "CONFIRMED" : "DECLINED", responseNote: note }, now)) as Appointment;
    await this.deps.notifications.notify({
      userId: a.requesterId,
      type: decision === "confirm" ? "appointment.confirmed" : "appointment.declined",
      title: decision === "confirm" ? "بازدید شما تأیید شد" : "درخواست بازدید رد شد",
      body: `«${a.propertyTitle}» — ${when(a.startsAt)}${note ? ` — پیام مالک: ${note}` : ""}`,
      href: "/dashboard/appointments",
    });
    return updated;
  }

  /** لغو توسط درخواست‌دهنده یا مالک (فقط برای زمان‌های آینده) */
  async cancel(user: Viewer, id: string): Promise<Appointment> {
    const u = this.needUser(user);
    const a = await this.deps.store.get(String(id).slice(0, 64));
    if (!a || (a.requesterId !== u.id && a.ownerId !== u.id)) throw new AppointmentError("NOT_FOUND", "درخواست پیدا نشد.");
    const now = this.now();
    if (a.status !== "PENDING" && a.status !== "CONFIRMED") throw new AppointmentError("CONFLICT", "این درخواست قابل لغو نیست.");
    if (a.startsAt.getTime() <= now.getTime()) throw new AppointmentError("CONFLICT", "زمان این بازدید گذشته است.");
    const updated = (await this.deps.store.update(a.id, { status: "CANCELLED" }, now)) as Appointment;
    const other = a.requesterId === u.id ? a.ownerId : a.requesterId;
    await this.deps.notifications.notify({ userId: other, type: "appointment.cancelled", title: "بازدید لغو شد", body: `بازدید «${a.propertyTitle}» در ${when(a.startsAt)} لغو شد.`, href: "/dashboard/appointments" });
    return updated;
  }

  async listMine(user: Viewer): Promise<{ asRequester: AppointmentView[]; asOwner: AppointmentView[] }> {
    const u = this.needUser(user);
    const now = this.now();
    const [mine, incoming] = await Promise.all([this.deps.store.listByRequester(u.id), can(u, "appointment:manage-own") ? this.deps.store.listByOwner(u.id) : Promise.resolve([])]);
    return { asRequester: mine.map((a) => this.view(a, "requester", now)), asOwner: incoming.map((a) => this.view(a, "owner", now)) };
  }

  /** یادآور ۲۴ ساعته (از Cron صدا زده می‌شود). برای هر قرار فقط یک‌بار (reminderSentAt). */
  async sendReminders(): Promise<number> {
    const now = this.now();
    const due = await this.deps.store.listDueForReminder(now, new Date(now.getTime() + REMINDER_HORIZON_MS));
    let n = 0;
    for (const a of due) {
      // ابتدا علامت می‌زنیم تا اجرای هم‌زمان/تکراری Cron اعلان دوباره نسازد
      if (!(await this.deps.store.update(a.id, { reminderSentAt: now }, now))) continue;
      const body = `«${a.propertyTitle}» — ${when(a.startsAt)}`;
      await this.deps.notifications.notify({ userId: a.requesterId, type: "appointment.reminder", title: "یادآوری بازدید فردا", body, href: "/dashboard/appointments" });
      await this.deps.notifications.notify({ userId: a.ownerId, type: "appointment.reminder", title: "یادآوری بازدید فردا", body, href: "/dashboard/appointments" });
      n++;
    }
    return n;
  }

  // ───── داخلی ─────

  private view(a: Appointment, role: "requester" | "owner", now: Date): AppointmentView {
    const future = a.startsAt.getTime() > now.getTime();
    const status = a.status === "PENDING" && !future ? "EXPIRED" : a.status;
    return {
      id: a.id, propertyId: a.propertyId, propertyTitle: a.propertyTitle, startsAt: a.startsAt, note: a.note, responseNote: a.responseNote, status, role,
      requesterName: role === "owner" ? a.requesterName : null,
      // موبایل درخواست‌دهنده فقط پس از تأیید برای مالک نمایان می‌شود
      requesterPhone: role === "owner" && a.status === "CONFIRMED" ? a.requesterPhone : null,
      canRespond: role === "owner" && a.status === "PENDING" && future,
      canCancel: (a.status === "PENDING" || a.status === "CONFIRMED") && future,
    };
  }

  private needUser(user: Viewer): User {
    if (!user || user.status !== "ACTIVE") throw new AppointmentError("UNAUTHENTICATED", "برای ادامه وارد شوید.");
    return user;
  }

  private async mustOwn(u: User, id: string): Promise<Appointment> {
    const a = await this.deps.store.get(String(id).slice(0, 64));
    if (!a || a.ownerId !== u.id) throw new AppointmentError("NOT_FOUND", "درخواست پیدا نشد.");
    return a;
  }
}
