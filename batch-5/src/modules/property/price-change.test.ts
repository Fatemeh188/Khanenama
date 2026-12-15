import { test } from "node:test";
import assert from "node:assert/strict";
import { PropertyService } from "./service.ts";
import { InMemoryPropertyStore, InMemoryStorage } from "./memory-store.ts";
import type { User } from "../auth/types.ts";

const owner: User = { id: "o1", phone: "+989120000000", name: null, status: "ACTIVE", roles: ["OWNER"], createdAt: new Date() };
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)]);
const input = { title: "آپارتمان نمونه در سعادت‌آباد", description: "آپارتمان دو خوابه با نور عالی و دسترسی آسان.", kind: "apartment", transaction: "SALE", neighborhood: "سعادت‌آباد", area: "120", bedrooms: "2", age: "3", price: "12500000000", amenities: ["parking"] };

function setup(autoApprove: boolean, failHook = false) {
  const changes: Array<[number, number]> = [];
  const svc = new PropertyService({ store: new InMemoryPropertyStore(), storage: new InMemoryStorage(), secret: "s".repeat(40), autoApprove, processImage: async (b) => ({ data: b, mime: "image/webp" }), onPriceChange: async (_p, from, to) => { if (failHook) throw new Error("boom"); changes.push([from, to]); } });
  return { svc, changes };
}
async function live(svc: PropertyService) {
  const p = await svc.create(owner, input);
  await svc.addImage(owner, p.id, JPEG);
  return svc.submit(owner, p.id);
}

test("تغییر قیمتِ آگهی منتشرشده ثبت می‌شود؛ ویرایش بدون تغییر قیمت نه", async () => {
  const { svc, changes } = setup(true);
  const p = await live(svc);
  await svc.update(owner, p.id, { ...input, description: "توضیح تازه برای آگهی که قیمتش عوض نشده است." });
  assert.equal(changes.length, 0);
  await svc.update(owner, p.id, { ...input, price: "11000000000" });
  assert.deepEqual(changes, [[12_500_000_000, 11_000_000_000]]);
});

test("پیش‌نویس (هنوز منتشرنشده) تاریخچه‌ی قیمت نمی‌سازد", async () => {
  const { svc, changes } = setup(true);
  const p = await svc.create(owner, input);
  await svc.update(owner, p.id, { ...input, price: "9000000000" });
  assert.equal(changes.length, 0);
});

test("شکست هوک ویرایش را خراب نمی‌کند", async () => {
  const { svc } = setup(true, true);
  const p = await live(svc);
  const u = await svc.update(owner, p.id, { ...input, price: "10000000000" });
  assert.equal(u.price, 10_000_000_000);
});
