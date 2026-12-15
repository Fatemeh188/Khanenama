import { prisma } from "../auth/prisma-store";
import type { Appointment, AppointmentStore, NewAppointment } from "./types";

const ACTIVE = ["PENDING", "CONFIRMED"] as const;

/** ⚠️ در این محیط ساخت، Prisma اجرا نشده؛ پس از migrate تأیید شود.
 *  محدودیت شناخته‌شده: بررسی «تداخل تأییدشده» اتمیک نیست (ایندکس یکتای جزئی نیازمند SQL دستی است). */
export class PrismaAppointmentStore implements AppointmentStore {
  create(d: NewAppointment, now: Date): Promise<Appointment> { return prisma.appointment.create({ data: { ...d, createdAt: now } }); }
  get(id: string): Promise<Appointment | null> { return prisma.appointment.findUnique({ where: { id } }); }
  async update(id: string, patch: Partial<Pick<Appointment, "status" | "responseNote" | "reminderSentAt">>, now: Date) {
    try { return await prisma.appointment.update({ where: { id }, data: { ...patch, updatedAt: now } }); } catch { return null; }
  }
  listByRequester(userId: string): Promise<Appointment[]> { return prisma.appointment.findMany({ where: { requesterId: userId }, orderBy: { startsAt: "asc" }, take: 200 }); }
  listByOwner(userId: string): Promise<Appointment[]> { return prisma.appointment.findMany({ where: { ownerId: userId }, orderBy: { startsAt: "asc" }, take: 200 }); }
  countActiveByRequester(userId: string, now: Date) { return prisma.appointment.count({ where: { requesterId: userId, status: { in: [...ACTIVE] }, startsAt: { gt: now } } }); }
  async hasActiveForPair(requesterId: string, propertyId: string, now: Date) { return (await prisma.appointment.count({ where: { requesterId, propertyId, status: { in: [...ACTIVE] }, startsAt: { gt: now } } })) > 0; }
  async hasPastConfirmedVisit(requesterId: string, ownerId: string, before: Date) { return (await prisma.appointment.count({ where: { requesterId, ownerId, status: "CONFIRMED", startsAt: { lt: before } } })) > 0; }
  async hasConfirmedAt(propertyId: string, startsAt: Date, excludeId?: string) {
    return (await prisma.appointment.count({ where: { propertyId, startsAt, status: "CONFIRMED", ...(excludeId ? { id: { not: excludeId } } : {}) } })) > 0;
  }
  listDueForReminder(now: Date, until: Date): Promise<Appointment[]> {
    return prisma.appointment.findMany({ where: { status: "CONFIRMED", reminderSentAt: null, startsAt: { gt: now, lte: until } } });
  }
}
