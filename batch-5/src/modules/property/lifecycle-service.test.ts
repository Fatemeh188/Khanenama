import { test } from "node:test";
import assert from "node:assert/strict";
import { PropertyService } from "./service.ts";
import { InMemoryPropertyStore, InMemoryStorage } from "./memory-store.ts";
import { PropertyError } from "./types.ts";
import type { User } from "../auth/types.ts";

const D = 86_400_000;
const user = (id: string): User => ({ id, phone: "+989120000000", name: null, status: "ACTIVE", roles: ["OWNER"], createdAt: new Date() });
const owner = user("o1"), other = user("o2");
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)]);
const input = { title: "آپارتمان نمونه در سعادت‌آباد", description: "آپارتمان دو خوابه با نور عالی و دسترسی آسان.", kind: "apartment", transaction: "SALE", neighborhood: "سعادت‌آباد", area: "120", bedrooms: "2", age: "3", price: "12500000000", amenities: ["parking"] };

function setup(opts: { autoApprove?: boolean; max?: number } = {}) {
  let t = new Date("2026-03-01T06:00:00Z");
  const store = new InMemoryPropertyStore();
  const events: string[] = [];
  const svc = new PropertyService({
    store, storage: new InMemoryStorage(), secret: "s".repeat(40), now: () => t, autoApprove: opts.autoApprove, maxActivePerUser: opts.max,
    processImage: async (b) => ({ data: b, mime: "image/webp" }),
    onExpire: async (p) => { events.push(`expired:${p.id}`); },
    onExpiring: async (p, left) => { events.push(`warn:${left}:${p.id}`); },
  });
  return { store, svc, events, advance: (days: number) => { t = new Date(t.getTime() + days * D); }, now: () => t };
}
async function published(s: ReturnType<typeof setup>) {
  const p = await s.svc.create(owner, input);
  await s.svc.addImage(owner, p.id, JPEG);
  await s.svc.submit(owner, p.id);
  return s.svc.moderate({ id: "m", phone: "+989120000001", name: null, status: "ACTIVE", roles: ["MODERATOR"], createdAt: new Date() }, p.id, "approve");
}
const code = (p: Promise<unknown>, c: string) => assert.rejects(p, (e: unknown) => e instanceof PropertyError && e.code === c);

test("انقضا: ۶۰ روز پس از انتشار؛ قبلش نه", async () => {
  const s = setup(); const p = await published(s);
  s.advance(59);
  assert.equal((await s.svc.expireStale()).expired, 0);
  assert.equal((await s.store.get(p.id))!.status, "PUBLISHED");
  s.advance(2);
  const r = await s.svc.expireStale();
  assert.equal(r.expired, 1);
  assert.equal((await s.store.get(p.id))!.status, "EXPIRED");
  assert.ok(s.events.includes(`expired:${p.id}`));
});
test("هشدار: دقیقاً روز ۷ و ۱ مانده", async () => {
  const s = setup(); const p = await published(s);
  const seen: number[] = [];
  for (let d = 0; d < 59; d++) { s.advance(1); const r = await s.svc.expireStale(); if (r.warned) seen.push(Math.ceil((new Date(p.publishedAt!).getTime() + 60 * D - s.now().getTime()) / D)); }
  assert.deepEqual(seen, [7, 1]);
});
test("تمدید منتشرشده فقط در ۱۴ روز آخر و فقط توسط مالک", async () => {
  const s = setup(); const p = await published(s);
  await code(s.svc.renew(owner, p.id), "CONFLICT");
  s.advance(50);
  await code(s.svc.renew(other, p.id), "NOT_FOUND");
  const r = await s.svc.renew(owner, p.id);
  assert.equal(r.status, "PUBLISHED");
  assert.equal(r.publishedAt!.getTime(), s.now().getTime());
  s.advance(20); // هنوز در مهلت جدید
  assert.equal((await s.svc.expireStale()).expired, 0);
});
test("تمدید آگهی منقضی ⇒ دوباره برای بررسی ناظر (نه انتشار مستقیم)", async () => {
  const s = setup(); const p = await published(s);
  s.advance(61); await s.svc.expireStale();
  const r = await s.svc.renew(owner, p.id);
  assert.equal(r.status, "SUBMITTED");
  assert.equal(r.publishedAt, null);
});
test("تمدید آگهی منقضی با AUTO_APPROVE (فقط دمو) مستقیم منتشر می‌شود", async () => {
  const s = setup({ autoApprove: true });
  const q = await s.svc.create(owner, input); await s.svc.addImage(owner, q.id, JPEG); await s.svc.submit(owner, q.id);
  s.advance(61); await s.svc.expireStale();
  assert.equal((await s.svc.renew(owner, q.id)).status, "PUBLISHED");
});
test("تمدید پیش‌نویس/در انتظار رد می‌شود", async () => {
  const s = setup(); const p = await s.svc.create(owner, input);
  await code(s.svc.renew(owner, p.id), "CONFLICT");
});
test("کپی آگهی: پیش‌نویس، بدون تصویر، مالک همان، سقف رعایت می‌شود", async () => {
  const s = setup({ max: 2 }); const p = await published(s);
  const c = await s.svc.duplicate(owner, p.id);
  assert.equal(c.status, "DRAFT"); assert.equal(c.images.length, 0); assert.equal(c.ownerId, owner.id);
  assert.equal(c.title, `${p.title} (کپی)`); assert.equal(c.price, p.price); assert.notEqual(c.id, p.id);
  assert.ok(Number.isFinite(c.approxLat) && Number.isFinite(c.approxLng));
  await code(s.svc.duplicate(owner, p.id), "LIMIT");
  await code(s.svc.duplicate(other, p.id), "NOT_FOUND");
});
test("آمار علاقه‌مندی: فقط آگهی‌های خود کاربر", async () => {
  const s = setup(); const p = await published(s);
  await s.svc.toggleFavorite(other, p.id); await s.svc.toggleFavorite(user("o3"), p.id);
  assert.deepEqual(await s.svc.favoriteCounts(owner, [p.id]), { [p.id]: 2 });
  assert.deepEqual(await s.svc.favoriteCounts(other, [p.id]), {});
});
