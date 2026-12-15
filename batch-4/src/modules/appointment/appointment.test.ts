import { test } from "node:test";
import assert from "node:assert/strict";
import { AppointmentService, MAX_ACTIVE_PER_USER, type PropertyRef } from "./service.ts";
import { InMemoryAppointmentStore } from "./memory-store.ts";
import { NotificationService } from "../notification/service.ts";
import { InMemoryNotificationStore } from "../notification/memory-store.ts";
import { AppointmentError } from "./types.ts";
import { checkSlot, generateSlots, tehranParts, fromTehran } from "./slots.ts";
import type { User } from "../auth/types.ts";

// ۱۴ آبان ۱۴۰۵ ≈ 2026-11-05، ساعت ۱۰:۰۰ تهران
const T0 = fromTehran(2026, 11, 5, 10, 0);
const user = (id: string, roles: User["roles"] = ["USER"], name: string | null = null): User => ({ id, phone: `+98912000000${id.length}${id.charCodeAt(0) % 10}`, name, status: "ACTIVE", roles, createdAt: T0 });
const OWNER = user("owner1", ["USER", "OWNER"], "مالک");
const BUYER = user("buyer1", ["USER"], "خریدار");
const PROPS: Record<string, PropertyRef> = {
  p1: { id: "p1", title: "آپارتمان نیاوران", ownerId: "owner1", status: "PUBLISHED" },
  p2: { id: "p2", title: "آپارتمان جردن", ownerId: "owner1", status: "PUBLISHED" },
  p3: { id: "p3", title: "ویلا", ownerId: "owner1", status: "PUBLISHED" },
  p4: { id: "p4", title: "زمین", ownerId: "owner1", status: "PUBLISHED" },
  draft: { id: "draft", title: "پیش‌نویس", ownerId: "owner1", status: "DRAFT" },
};
function setup() {
  let t = T0.getTime();
  const nstore = new InMemoryNotificationStore();
  const notifications = new NotificationService(nstore, () => new Date(t));
  const svc = new AppointmentService({ store: new InMemoryAppointmentStore(), notifications, lookupProperty: async (id) => PROPS[id] ?? null, now: () => new Date(t) });
  return { svc, notifications, advance: (ms: number) => { t += ms; } };
}
const slot = (dayOffset: number, h = 11, m = 0) => { const p = tehranParts(T0); return fromTehran(p.year, p.month, p.day + dayOffset, h, m).toISOString(); };
const code = (p: Promise<unknown>, c: string) => assert.rejects(p, (e: unknown) => e instanceof AppointmentError && e.code === c);

test("زمان‌ها: ساعت کاری، شبکه‌ی نیم‌ساعته، حداقل ۲ ساعت و حداکثر ۳۰ روز", () => {
  assert.equal(checkSlot(slot(1, 9, 0), T0).ok, true);
  assert.equal(checkSlot(slot(1, 18, 30), T0).ok, true);
  assert.equal(checkSlot(slot(1, 19, 0), T0).ok, false);
  assert.equal(checkSlot(slot(1, 8, 30), T0).ok, false);
  assert.equal(checkSlot(slot(1, 11, 15), T0).ok, false);
  assert.equal(checkSlot(slot(0, 11, 30), T0).ok, false); // کمتر از ۲ ساعت
  assert.equal(checkSlot(slot(0, 12, 0), T0).ok, true);   // دقیقاً ۲ ساعت بعد
  assert.equal(checkSlot(slot(30, 10), T0).ok, true);  // دقیقاً ۳۰ روز
  assert.equal(checkSlot(slot(30, 11), T0).ok, false); // کمی بیش از ۳۰ روز
  assert.equal(checkSlot(slot(31, 11), T0).ok, false);
  assert.equal(checkSlot("not a date", T0).ok, false);
  assert.equal(checkSlot(12345, T0).ok, false);
  assert.equal(checkSlot(slot(-1, 11), T0).ok, false);
});

test("generateSlots: همه معتبرند، مرتب‌اند و امروز فقط ساعت‌های آینده را دارد", () => {
  const days = generateSlots(T0);
  assert.ok(days.length >= 14);
  for (const d of days) for (const s of d.slots) assert.equal(checkSlot(s.toISOString(), T0).ok, true);
  const first = days[0]!;
  assert.deepEqual(tehranParts(first.slots[0]!), { ...tehranParts(first.slots[0]!), hour: 12, minute: 0 });
});

test("رزرو موفق: اعلان برای مالک و عکس لحظه‌ای عنوان/نام", async () => {
  const { svc, notifications } = setup();
  const a = await svc.request(BUYER, "p1", slot(1), "  ساعت‌ها  ");
  assert.equal(a.status, "PENDING");
  assert.equal(a.propertyTitle, "آپارتمان نیاوران");
  assert.equal(a.note, "ساعت‌ها");
  assert.equal(await notifications.unreadCount("owner1"), 1);
  assert.equal(await notifications.unreadCount("buyer1"), 0);
});

test("قوانین رزرو: ناشناس، آگهی غیرمنتشر/ناموجود، آگهی خودم، تکراری، سقف، زمان نامعتبر", async () => {
  const { svc } = setup();
  await code(svc.request(null, "p1", slot(1)), "UNAUTHENTICATED");
  await code(svc.request(BUYER, "draft", slot(1)), "NOT_FOUND");
  await code(svc.request(BUYER, "nope", slot(1)), "NOT_FOUND");
  await code(svc.request(OWNER, "p1", slot(1)), "CONFLICT");
  await code(svc.request(BUYER, "p1", slot(0, 11)), "VALIDATION");
  await svc.request(BUYER, "p1", slot(1));
  await code(svc.request(BUYER, "p1", slot(2)), "CONFLICT"); // دومی برای همان آگهی
  await svc.request(BUYER, "p2", slot(1));
  await svc.request(BUYER, "p3", slot(1));
  assert.equal(MAX_ACTIVE_PER_USER, 3);
  await code(svc.request(BUYER, "p4", slot(1)), "LIMIT");
});

test("تأیید: فقط مالک؛ دیگران «پیدا نشد»؛ اعلان به درخواست‌دهنده؛ موبایل فقط پس از تأیید", async () => {
  const { svc, notifications } = setup();
  const a = await svc.request(BUYER, "p1", slot(1));
  const other = user("other1", ["USER", "OWNER"]);
  await code(svc.respond(other, a.id, "confirm"), "NOT_FOUND");
  await code(svc.respond(BUYER, a.id, "confirm"), "NOT_FOUND"); // درخواست‌دهنده نمی‌تواند خودش تأیید کند
  let v = (await svc.listMine(OWNER)).asOwner[0]!;
  assert.equal(v.requesterPhone, null);
  assert.equal(v.canRespond, true);
  await code(svc.respond(OWNER, a.id, "maybe"), "VALIDATION");
  await svc.respond(OWNER, a.id, "confirm", "منتظرم");
  v = (await svc.listMine(OWNER)).asOwner[0]!;
  assert.equal(v.status, "CONFIRMED");
  assert.ok(v.requesterPhone);
  assert.equal(v.canRespond, false);
  assert.equal(await notifications.unreadCount("buyer1"), 1);
  await code(svc.respond(OWNER, a.id, "decline"), "CONFLICT"); // دوباره پاسخ نمی‌شود
  const mine = (await svc.listMine(BUYER)).asRequester[0]!;
  assert.equal(mine.requesterPhone, null); // درخواست‌دهنده شماره‌ی خودش را در این نما نمی‌گیرد
  assert.equal(mine.responseNote, "منتظرم");
});

test("تداخل: دو درخواست هم‌زمان؛ تأیید دومی رد می‌شود ولی رد کردن ممکن است", async () => {
  const { svc } = setup();
  const b2 = user("buyer2");
  const a1 = await svc.request(BUYER, "p1", slot(1, 15));
  const a2 = await svc.request(b2, "p1", slot(1, 15));
  await svc.respond(OWNER, a1.id, "confirm");
  await code(svc.respond(OWNER, a2.id, "confirm"), "CONFLICT");
  await code(svc.request(user("buyer3"), "p1", slot(1, 15)), "CONFLICT");
  await svc.respond(OWNER, a2.id, "decline", "زمان پر است");
});

test("لغو: هر دو طرف می‌توانند؛ غیرمرتبط نه؛ اعلان به طرف مقابل؛ لغوشده دوباره لغو نمی‌شود", async () => {
  const { svc, notifications } = setup();
  const a = await svc.request(BUYER, "p1", slot(1));
  await code(svc.cancel(user("stranger1"), a.id), "NOT_FOUND");
  await svc.cancel(BUYER, a.id);
  assert.equal(await notifications.unreadCount("owner1"), 2); // درخواست + لغو
  await code(svc.cancel(BUYER, a.id), "CONFLICT");
  const b = await svc.request(BUYER, "p1", slot(2));
  await svc.respond(OWNER, b.id, "confirm");
  await svc.cancel(OWNER, b.id);
  assert.equal(await notifications.unreadCount("buyer1"), 2);
  // درخواست لغوشده جای فعال را آزاد می‌کند
  await svc.request(BUYER, "p1", slot(3));
});

test("درخواست بدون پاسخِ گذشته «منقضی» نمایش داده می‌شود و قابل تأیید نیست", async () => {
  const { svc, advance } = setup();
  const a = await svc.request(BUYER, "p1", slot(1));
  advance(3 * 86_400_000);
  const v = (await svc.listMine(OWNER)).asOwner[0]!;
  assert.equal(v.status, "EXPIRED");
  assert.equal(v.canRespond, false);
  assert.equal(v.canCancel, false);
  await code(svc.respond(OWNER, a.id, "confirm"), "CONFLICT");
  await code(svc.cancel(BUYER, a.id), "CONFLICT");
});

test("یادآور: فقط تأییدشده‌های ≤۲۴ ساعت، یک‌بار برای هر قرار، برای هر دو طرف", async () => {
  const { svc, notifications, advance } = setup();
  const near = await svc.request(BUYER, "p1", slot(1, 9));   // ~۲۳ ساعت بعد
  const far = await svc.request(BUYER, "p2", slot(5, 9));
  const pending = await svc.request(BUYER, "p3", slot(1, 10));
  await svc.respond(OWNER, near.id, "confirm");
  await svc.respond(OWNER, far.id, "confirm");
  assert.equal(await svc.sendReminders(), 1);
  assert.equal(await svc.sendReminders(), 0); // تکراری نمی‌شود
  const buyerNotes = await notifications.list("buyer1");
  assert.equal(buyerNotes.filter((n) => n.type === "appointment.reminder").length, 1);
  assert.equal((await notifications.list("owner1")).filter((n) => n.type === "appointment.reminder").length, 1);
  advance(4 * 86_400_000);
  assert.equal(await svc.sendReminders(), 1); // اکنون قرار دوم در بازه است
  assert.ok(pending);
});

test("اعلان‌ها: خواندن فقط برای صاحب؛ href بیرونی پاک می‌شود؛ متن بریده می‌شود", async () => {
  const { notifications } = setup();
  await notifications.notify({ userId: "u1", type: "t", title: "x".repeat(500), body: "b".repeat(900), href: "https://evil.example" });
  await notifications.notify({ userId: "u1", type: "t", title: "a", body: "b", href: "//evil.example" });
  await notifications.notify({ userId: "u1", type: "t", title: "a", body: "b", href: "/dashboard" });
  const list = await notifications.list("u1");
  assert.equal(list.length, 3);
  assert.ok(list.every((n) => n.title.length <= 120 && n.body.length <= 400));
  assert.deepEqual(list.map((n) => n.href).filter(Boolean), ["/dashboard"]);
  assert.equal(list.filter((n) => n.href === null).length, 2);
  assert.equal(await notifications.markRead("u2", list[0]!.id), false); // کاربر دیگر
  assert.equal(await notifications.unreadCount("u1"), 3);
  assert.equal(await notifications.markRead("u1", list[0]!.id), true);
  assert.equal(await notifications.unreadCount("u1"), 2);
  assert.equal(await notifications.markAllRead("u1"), 2);
  assert.equal(await notifications.unreadCount("u1"), 0);
});
