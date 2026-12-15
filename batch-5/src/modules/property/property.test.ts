import { test } from "node:test";
import assert from "node:assert/strict";
import { PropertyService } from "./service.ts";
import { InMemoryPropertyStore, InMemoryStorage } from "./memory-store.ts";
import { PropertyError } from "./types.ts";
import { ForbiddenError } from "../rbac/permissions.ts";
import { validatePropertyInput, toNumber, cleanText } from "./validation.ts";
import { approximateLocation, distanceMeters, circlePolygon } from "./location.ts";
import { checkImage, detectImageType, MAX_IMAGE_BYTES } from "./images.ts";
import type { Role, User } from "../auth/types.ts";

const SECRET = "test-secret-test-secret-test-secret-1234";
const user = (id: string, roles: Role[] = ["OWNER"], status: User["status"] = "ACTIVE"): User => ({ id, phone: "+989120000000", name: null, status, roles, createdAt: new Date() });
const owner = user("owner-1");
const other = user("owner-2");
const moderator = user("mod-1", ["MODERATOR"]);
const plain = user("user-1", ["USER"]);

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 2)]);

const sale = {
  title: "آپارتمان نوساز در سعادت‌آباد", description: "آپارتمان دو خوابه با نور عالی و دسترسی آسان به مترو.",
  kind: "apartment", transaction: "SALE", neighborhood: "سعادت‌آباد", area: "۱۲۰", bedrooms: "۲", age: "۳", floor: "۴", totalFloors: "۵",
  price: "۱۲٬۵۰۰٬۰۰۰٬۰۰۰", amenities: ["parking", "elevator", "hack"], address: "خیابان فرضی، پلاک ۱۲",
};

function setup(opts: { autoApprove?: boolean; maxActivePerUser?: number } = {}) {
  const store = new InMemoryPropertyStore();
  const storage = new InMemoryStorage();
  const svc = new PropertyService({ store, storage, secret: SECRET, processImage: async (b) => ({ data: b, mime: "image/webp" }), ...opts });
  return { store, storage, svc };
}
async function rejects(p: Promise<unknown>, code: string) {
  await assert.rejects(p, (e: unknown) => e instanceof PropertyError && e.code === code, `expected ${code}`);
}

// ─── اعتبارسنجی ───
test("اعتبارسنجی: ورودی درست با ارقام فارسی و جداکننده", () => {
  const r = validatePropertyInput(sale);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.value.area, 120);
    assert.equal(r.value.price, 12_500_000_000);
    assert.deepEqual(r.value.amenities, ["parking", "elevator"]); // مقدار ناشناس حذف شد
    assert.equal(r.value.district, 2);
    assert.equal(r.value.city, "تهران");
  }
});

test("اعتبارسنجی: خطاها به تفکیک فیلد", () => {
  const r = validatePropertyInput({ ...sale, title: "ab", area: "5", price: "abc", neighborhood: "جای ناشناس", kind: "castle" });
  assert.ok(!r.ok);
  if (!r.ok) for (const k of ["title", "area", "price", "neighborhood", "kind"]) assert.ok(r.errors[k], k);
});

test("اعتبارسنجی: قیمت‌ها متناسب با نوع معامله", () => {
  const rent = validatePropertyInput({ ...sale, transaction: "RENT", price: undefined, deposit: "500000000", monthlyRent: "۲۰٬۰۰۰٬۰۰۰" });
  assert.ok(rent.ok && rent.value.monthlyRent === 20_000_000 && rent.value.price === null);
  const noRent = validatePropertyInput({ ...sale, transaction: "RENT", price: undefined, deposit: "500000000" });
  assert.ok(!noRent.ok && noRent.errors.monthlyRent);
  const full = validatePropertyInput({ ...sale, transaction: "FULL_DEPOSIT", price: undefined, deposit: "4000000000" });
  assert.ok(full.ok && full.value.deposit === 4_000_000_000 && full.value.monthlyRent === null);
});

test("اعتبارسنجی: طبقه بیشتر از تعداد طبقات و مختصات خارج از تهران", () => {
  const f = validatePropertyInput({ ...sale, floor: "9", totalFloors: "5" });
  assert.ok(!f.ok && f.errors.floor);
  const far = validatePropertyInput({ ...sale, lat: "48.5", lng: "2.3" });
  assert.ok(!far.ok && far.errors.location);
  const half = validatePropertyInput({ ...sale, lat: "35.78" });
  assert.ok(!half.ok && half.errors.location);
  const ok = validatePropertyInput({ ...sale, lat: "35.79", lng: "51.38" });
  assert.ok(ok.ok && ok.value.lat === 35.79);
});

test("toNumber و cleanText", () => {
  assert.equal(toNumber("۱٬۲۳۴"), 1234);
  assert.equal(toNumber(""), null);
  assert.ok(Number.isNaN(toNumber("12abc")));
  assert.ok(Number.isNaN(toNumber("-5")));
  assert.ok(Number.isNaN(toNumber({})));
  assert.equal(cleanText("  سلام \u0000‮  دنیا  ", 50), "سلام دنیا");
  assert.equal(cleanText(42, 10), "");
});

// ─── مختصات ───
test("مختصات تقریبی: ثابت، دور از نقطه‌ی دقیق (۱۰۰ تا ۲۵۰ متر) و وابسته به راز", () => {
  const a = approximateLocation(SECRET, "p1", 35.79, 51.38);
  assert.deepEqual(a, approximateLocation(SECRET, "p1", 35.79, 51.38));
  const d = distanceMeters({ lat: 35.79, lng: 51.38 }, a);
  assert.ok(d >= 90 && d <= 270, String(d));
  assert.notDeepEqual(a, approximateLocation(SECRET, "p2", 35.79, 51.38));
  assert.notDeepEqual(a, approximateLocation("another-secret-another-secret-12345", "p1", 35.79, 51.38));
});

// ─── تصویر ───
test("تشخیص تصویر بر اساس محتوا، نه نام", () => {
  assert.equal(detectImageType(JPEG), "jpeg");
  assert.equal(detectImageType(PNG), "png");
  assert.equal(detectImageType(Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP"), Buffer.alloc(8)])), "webp");
  assert.equal(detectImageType(Buffer.from("<svg onload=alert(1)></svg>........")), null);
  assert.equal(detectImageType(Buffer.from("MZ" + "x".repeat(40))), null); // اجرایی
  assert.equal(checkImage(Buffer.alloc(0)).ok, false);
  assert.equal(checkImage(Buffer.alloc(MAX_IMAGE_BYTES + 1, 0xff)).ok, false);
});

// ─── سرویس: دسترسی ───
test("ساخت آگهی: کاربر عادی ممنوع، ناشناس ممنوع، مالک مجاز", async () => {
  const { svc } = setup();
  await assert.rejects(svc.create(plain, sale), (e: unknown) => e instanceof ForbiddenError && e.permission === "property:create");
  await rejects(svc.create(null, sale), "UNAUTHENTICATED");
  await rejects(svc.create(user("s", ["OWNER"], "SUSPENDED"), sale), "UNAUTHENTICATED");
  const p = await svc.create(owner, sale);
  assert.equal(p.status, "DRAFT");
  assert.equal(p.ownerId, owner.id);
  assert.notEqual(p.approxLat, p.lat); // تقریبی با دقیق فرق دارد
});

test("اعتبارسنجی ورودی در ساخت و محدودیت تعداد آگهی", async () => {
  const { svc } = setup({ maxActivePerUser: 2 });
  await assert.rejects(svc.create(owner, { ...sale, title: "x" }), (e: unknown) => e instanceof PropertyError && e.code === "VALIDATION" && !!e.fields?.title);
  await svc.create(owner, sale);
  await svc.create(owner, sale);
  await rejects(svc.create(owner, sale), "LIMIT");
  await svc.create(other, sale); // سقف برای هر کاربر جداست
});

test("IDOR: دیگران نمی‌توانند آگهی را ببینند/ویرایش/حذف/ارسال کنند (و وجودش لو نمی‌رود)", async () => {
  const { svc } = setup();
  const p = await svc.create(owner, sale);
  await rejects(svc.update(other, p.id, sale), "NOT_FOUND");
  await rejects(svc.remove(other, p.id), "NOT_FOUND");
  await rejects(svc.submit(other, p.id), "NOT_FOUND");
  await rejects(svc.addImage(other, p.id, JPEG), "NOT_FOUND");
  await rejects(svc.update(moderator, p.id, sale), "NOT_FOUND"); // ناظر محتوا را ویرایش نمی‌کند
  assert.equal(await svc.getForViewer(other, p.id), null);
  assert.equal(await svc.getForViewer(null, p.id), null); // پیش‌نویس عمومی نیست
  assert.ok(await svc.getForViewer(owner, p.id));
  assert.ok(await svc.getForViewer(moderator, p.id));
});

// ─── جریان انتشار ───
test("ارسال بدون تصویر رد می‌شود؛ با تصویر → در انتظار بررسی", async () => {
  const { svc } = setup();
  const p = await svc.create(owner, sale);
  await assert.rejects(svc.submit(owner, p.id), (e: unknown) => e instanceof PropertyError && e.code === "VALIDATION");
  await svc.addImage(owner, p.id, JPEG);
  const s = await svc.submit(owner, p.id);
  assert.equal(s.status, "SUBMITTED");
  assert.equal(await svc.getForViewer(null, p.id), null); // هنوز عمومی نیست
  await rejects(svc.submit(owner, p.id), "CONFLICT"); // ارسال مجدد
});

test("نظارت: فقط ناظر؛ تأیید → منتشر؛ رد بدون توضیح ممنوع", async () => {
  const { svc } = setup();
  const p = await svc.create(owner, sale);
  await svc.addImage(owner, p.id, JPEG);
  await svc.submit(owner, p.id);
  await assert.rejects(svc.moderate(owner, p.id, "approve"), /دسترسی کافی/);
  await assert.rejects(svc.moderate(user("a", ["ADMIN"]), p.id, "approve"), /دسترسی کافی/); // مدیر ≠ ناظر
  await rejects(svc.moderate(moderator, p.id, "reject"), "VALIDATION");
  const rej = await svc.moderate(moderator, p.id, "reject", "عکس‌ها واضح نیست");
  assert.equal(rej.status, "REJECTED");
  assert.equal(rej.moderationNote, "عکس‌ها واضح نیست");
  await rejects(svc.moderate(moderator, p.id, "approve"), "CONFLICT"); // دیگر در انتظار نیست
  await svc.submit(owner, p.id); // مالک پس از رد دوباره ارسال می‌کند
  const ok = await svc.moderate(moderator, p.id, "approve");
  assert.equal(ok.status, "PUBLISHED");
  assert.equal((await svc.listPublished()).length, 1);
});

test("نمای عمومی آدرس و مختصات دقیق و شناسه‌ی مالک را نمی‌دهد", async () => {
  const { svc } = setup({ autoApprove: true });
  const p = await svc.create(owner, { ...sale, lat: "35.79", lng: "51.38" });
  await svc.addImage(owner, p.id, JPEG);
  await svc.submit(owner, p.id);
  const pub = (await svc.getForViewer(null, p.id))!;
  assert.equal(pub.canSeePrivate, false);
  assert.equal(pub.property.address, null);
  assert.equal(pub.property.ownerId, "");
  assert.notEqual(pub.property.lat, 35.79);
  assert.equal(pub.property.lat, pub.property.approxLat);
  const mine = (await svc.getForViewer(owner, p.id))!;
  assert.equal(mine.property.address, "خیابان فرضی، پلاک ۱۲");
  assert.equal(mine.property.lat, 35.79);
  const list = await svc.listPublished();
  assert.ok(list.every((x) => x.address === null && x.ownerId === ""));
});

test("ویرایش آگهی منتشرشده آن را دوباره به بررسی می‌فرستد (مگر autoApprove)", async () => {
  const a = setup();
  const p = await a.svc.create(owner, sale);
  await a.svc.addImage(owner, p.id, JPEG);
  await a.svc.submit(owner, p.id);
  await a.svc.moderate(moderator, p.id, "approve");
  const edited = await a.svc.update(owner, p.id, { ...sale, title: "عنوان جدید و معتبر" });
  assert.equal(edited.status, "SUBMITTED");
  assert.equal(edited.publishedAt, null);
  assert.equal((await a.svc.listPublished()).length, 0);

  const b = setup({ autoApprove: true });
  const q = await b.svc.create(owner, sale);
  await b.svc.addImage(owner, q.id, JPEG);
  await b.svc.submit(owner, q.id);
  assert.equal((await b.svc.update(owner, q.id, sale)).status, "PUBLISHED");
});

// ─── تصاویر ───
test("آپلود: نام تصادفی، فایل نامعتبر رد، سقف ۱۰ تصویر، حذف تصویر آگهی دیگر ممنوع", async () => {
  const { svc, storage } = setup();
  const p = await svc.create(owner, sale);
  await rejects(svc.addImage(owner, p.id, Buffer.from("<svg onload=alert(1)></svg>.......")), "BAD_IMAGE");
  const img = await svc.addImage(owner, p.id, PNG);
  assert.match(img.storageKey, /^properties\/[0-9a-f-]+\/[0-9a-f-]+\.webp$/);
  assert.ok(storage.files.has(img.storageKey));
  assert.equal(img.sortOrder, 0);
  for (let i = 0; i < 9; i++) await svc.addImage(owner, p.id, JPEG);
  await rejects(svc.addImage(owner, p.id, JPEG), "LIMIT");

  const q = await svc.create(owner, sale);
  await rejects(svc.removeImage(owner, q.id, img.id), "NOT_FOUND"); // تصویر متعلق به آگهی دیگر
  await svc.removeImage(owner, p.id, img.id);
  assert.equal(storage.files.has(img.storageKey), false);
});

test("پردازش ناموفق تصویر: خطای BAD_IMAGE و بدون فایل یتیم", async () => {
  const store = new InMemoryPropertyStore();
  const storage = new InMemoryStorage();
  const svc = new PropertyService({ store, storage, secret: SECRET, processImage: async () => { throw new Error("corrupt"); } });
  const p = await svc.create(owner, sale);
  await rejects(svc.addImage(owner, p.id, JPEG), "BAD_IMAGE");
  assert.equal(storage.files.size, 0);
});

test("حذف آگهی فایل‌های تصویر را هم پاک می‌کند", async () => {
  const { svc, storage } = setup();
  const p = await svc.create(owner, sale);
  await svc.addImage(owner, p.id, JPEG);
  await svc.addImage(owner, p.id, PNG);
  assert.equal(storage.files.size, 2);
  await svc.remove(owner, p.id);
  assert.equal(storage.files.size, 0);
  assert.equal(await svc.getForViewer(owner, p.id), null);
});

// ─── علاقه‌مندی ───
test("علاقه‌مندی: فقط آگهی منتشرشده، تغییر وضعیت رفت‌وبرگشتی، لیست کاربر", async () => {
  const { svc } = setup({ autoApprove: true });
  const p = await svc.create(owner, sale);
  await rejects(svc.toggleFavorite(plain, p.id), "NOT_FOUND"); // پیش‌نویس
  await svc.addImage(owner, p.id, JPEG);
  await svc.submit(owner, p.id);
  await rejects(svc.toggleFavorite(null, p.id), "UNAUTHENTICATED");
  assert.equal(await svc.toggleFavorite(plain, p.id), true);
  assert.deepEqual([...(await svc.favoriteIds(plain))], [p.id]);
  assert.equal((await svc.listFavorites(plain)).length, 1);
  assert.equal((await svc.favoriteIds(other)).size, 0); // علاقه‌مندی کاربران جداست
  assert.equal(await svc.toggleFavorite(plain, p.id), false);
  assert.equal((await svc.listFavorites(plain)).length, 0);
});

test("circlePolygon: بسته و با شعاع درست", () => {
  const pts = circlePolygon(35.79, 51.38, 250);
  assert.equal(pts.length, 49);
  assert.deepEqual(pts[0], pts[pts.length - 1]);
  for (const [lng, lat] of pts) assert.ok(Math.abs(distanceMeters({ lat: 35.79, lng: 51.38 }, { lat, lng }) - 250) < 3);
});

test("toListing: آگهی عمومی بدون آدرس/مالک و با تصاویر مرتب‌شده", async () => {
  const { toListing } = await import("./listing-map.ts");
  const { PropertyService } = await import("./service.ts");
  const base = { title: "x".repeat(10), description: "d".repeat(40), kind: "apartment", transaction: "SALE", city: "تهران", neighborhood: "نیاوران", district: 1, address: "خیابان سری ۴", videoUrl: null, lat: 35.8, lng: 51.4, area: 90, bedrooms: 2, floor: 2, totalFloors: 5, age: 3, price: 5e9, deposit: null, monthlyRent: null, amenities: [], id: "p1", ownerId: "u1", approxLat: 35.801, approxLng: 51.402, status: "PUBLISHED", moderationNote: null, createdAt: new Date(1000), updatedAt: new Date(1000), publishedAt: new Date(5000),
    images: [{ id: "b", propertyId: "p1", storageKey: "k2", url: "/u/2.webp", sortOrder: 1, mime: "image/webp", size: 1 }, { id: "a", propertyId: "p1", storageKey: "k1", url: "/u/1.webp", sortOrder: 0, mime: "image/webp", size: 1 }] } as unknown as import("./types.ts").Property;
  const l = toListing(PropertyService.toPublic(base));
  assert.deepEqual(l.images, ["/u/1.webp", "/u/2.webp"]);
  assert.equal(l.live, true);
  assert.equal(l.lat, 35.801);
  assert.equal(l.price, 5e9);
  assert.equal(l.deposit, undefined);
  assert.equal(l.publishedOrder, 5000);
  assert.equal(JSON.stringify(l).includes("خیابان سری"), false);
  assert.equal(JSON.stringify(l).includes("u1"), false);
});
