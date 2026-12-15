import { randomUUID } from "node:crypto";
import type { Appointment, AppointmentStore, NewAppointment } from "./types";

const active = (a: Appointment, now: Date) => (a.status === "PENDING" || a.status === "CONFIRMED") && a.startsAt.getTime() > now.getTime();
const byStart = (a: Appointment, b: Appointment) => a.startsAt.getTime() - b.startsAt.getTime();

export class InMemoryAppointmentStore implements AppointmentStore {
  private items: Appointment[] = [];
  async create(d: NewAppointment, now: Date) {
    const row: Appointment = { id: randomUUID(), ...d, status: "PENDING", responseNote: null, reminderSentAt: null, createdAt: now, updatedAt: now };
    this.items.push(row);
    return { ...row };
  }
  async get(id: string) { const r = this.items.find((i) => i.id === id); return r ? { ...r } : null; }
  async update(id: string, patch: Partial<Pick<Appointment, "status" | "responseNote" | "reminderSentAt">>, now: Date) {
    const r = this.items.find((i) => i.id === id);
    if (!r) return null;
    Object.assign(r, patch, { updatedAt: now });
    return { ...r };
  }
  async listByRequester(userId: string) { return this.items.filter((i) => i.requesterId === userId).sort(byStart).map((i) => ({ ...i })); }
  async listByOwner(userId: string) { return this.items.filter((i) => i.ownerId === userId).sort(byStart).map((i) => ({ ...i })); }
  async countActiveByRequester(userId: string, now: Date) { return this.items.filter((i) => i.requesterId === userId && active(i, now)).length; }
  async hasActiveForPair(requesterId: string, propertyId: string, now: Date) { return this.items.some((i) => i.requesterId === requesterId && i.propertyId === propertyId && active(i, now)); }
  async hasPastConfirmedVisit(requesterId: string, ownerId: string, before: Date) { return this.items.some((i) => i.requesterId === requesterId && i.ownerId === ownerId && i.status === "CONFIRMED" && i.startsAt < before); }
  async hasConfirmedAt(propertyId: string, startsAt: Date, excludeId?: string) {
    return this.items.some((i) => i.propertyId === propertyId && i.status === "CONFIRMED" && i.startsAt.getTime() === startsAt.getTime() && i.id !== excludeId);
  }
  async listDueForReminder(now: Date, until: Date) {
    return this.items.filter((i) => i.status === "CONFIRMED" && !i.reminderSentAt && i.startsAt > now && i.startsAt <= until).map((i) => ({ ...i }));
  }
}
