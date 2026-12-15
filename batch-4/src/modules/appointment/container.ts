import { AppointmentService } from "./service";
import { InMemoryAppointmentStore } from "./memory-store";
import { NotificationService } from "../notification/service";
import { InMemoryNotificationStore } from "../notification/memory-store";
import { getPropertyService, isLiveData } from "../property/container";
import type { AppointmentStore } from "./types";
import type { NotificationStore } from "../notification/types";

const g = globalThis as unknown as { __khAppt?: AppointmentService; __khNotif?: NotificationService };

export async function getNotificationService(): Promise<NotificationService> {
  if (g.__khNotif) return g.__khNotif;
  let store: NotificationStore;
  if (isLiveData()) store = new (await import("../notification/prisma-store")).PrismaNotificationStore();
  else store = new InMemoryNotificationStore();
  const { makeSmsNotifier } = await import("../notification/sms-notifier");
  const smsNotifier = makeSmsNotifier({
    enabled: () => process.env.SMS_NOTIFY === "true" && !!process.env.KAVENEGAR_API_KEY,
    getPhone: async (id) => { const { store: as } = await (await import("../auth/container")).getAuth(); return (await as.getUser(id))?.phone ?? null; },
    send: async (phone, msg) => { const { sms } = await (await import("../auth/container")).getAuth(); await sms.send(phone, msg); },
    siteUrl: process.env.SITE_URL,
  });
  return (g.__khNotif = new NotificationService(store, undefined, smsNotifier));
}

export async function getAppointmentService(): Promise<AppointmentService> {
  if (g.__khAppt) return g.__khAppt;
  let store: AppointmentStore;
  if (isLiveData()) store = new (await import("./prisma-store")).PrismaAppointmentStore();
  else store = new InMemoryAppointmentStore();
  const props = await getPropertyService();
  return (g.__khAppt = new AppointmentService({
    store,
    notifications: await getNotificationService(),
    lookupProperty: async (id) => {
      const r = await props.getRef(id);
      return r;
    },
  }));
}

/** رزرو بازدید فقط روی آگهی‌های واقعی (دیتابیس) ممکن است؛ آگهی نمایشی مالک ندارد. */
export const appointmentsEnabled = () => isLiveData();
