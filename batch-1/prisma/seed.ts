/**
 * آگهی‌های نمونه‌ی آزمایشی (فقط برای دمو/توسعه) — ۳ آپارتمان مشابه در نیاوران تا «بررسی قیمت» داده‌ی کافی داشته باشد.
 * همه‌ی آگهی‌ها «نمونه» برچسب دارند. اجرا:   npm run db:seed        حذف:   npm run db:seed -- --remove
 * نیازمند .env.local با DATABASE_URL (و DIRECT_URL) و SESSION_SECRET. چند بار اجرا بی‌خطر است (upsert با شناسه‌ی ثابت).
 */
import { PrismaClient } from "@prisma/client";
import { approximateLocation } from "../src/modules/property/location";
import { getNeighborhood } from "../src/data/neighborhoods";

const prisma = new PrismaClient();
const OWNER_PHONE = "+989990000001"; // شماره‌ی ساختگی؛ فقط مالک آگهی‌های نمونه
const OWNER_ID = "seed-owner";
const NB = getNeighborhood("نیاوران");

const SAMPLES = [
  { id: "seed-niavaran-1", area: 92, unit: 96_000_000, bedrooms: 2, floor: 3, totalFloors: 5, age: 6, image: "/demo/properties/p1.jpg", daysAgo: 40, off: [0.0012, -0.0008] },
  { id: "seed-niavaran-2", area: 100, unit: 100_000_000, bedrooms: 2, floor: 2, totalFloors: 4, age: 4, image: "/demo/properties/p2.jpg", daysAgo: 20, off: [-0.0010, 0.0014] },
  { id: "seed-niavaran-3", area: 108, unit: 104_000_000, bedrooms: 3, floor: 4, totalFloors: 6, age: 3, image: "/demo/properties/p3.jpg", daysAgo: 10, off: [0.0006, 0.0011] },
] as const;

async function remove() {
  const n = await prisma.property.deleteMany({ where: { id: { in: SAMPLES.map((s) => s.id) } } });
  await prisma.user.deleteMany({ where: { id: OWNER_ID } });
  console.log(`حذف شد: ${n.count} آگهی نمونه و کاربر نمونه.`);
}

async function seed() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET (حداقل ۳۲ نویسه) در .env.local لازم است.");
  if (!NB) throw new Error("محله‌ی نیاوران پیدا نشد.");
  await prisma.user.upsert({
    where: { id: OWNER_ID }, update: {},
    create: { id: OWNER_ID, phone: OWNER_PHONE, name: "مالک نمونه", roles: { create: [{ role: "USER" }, { role: "OWNER" }] } },
  });
  for (const s of SAMPLES) {
    const lat = Number((NB.lat + s.off[0]).toFixed(6));
    const lng = Number((NB.lng + s.off[1]).toFixed(6));
    const approx = approximateLocation(secret, s.id, lat, lng);
    const publishedAt = new Date(Date.now() - s.daysAgo * 86_400_000);
    const data = {
      ownerId: OWNER_ID, title: `نمونه: آپارتمان ${s.area} متری در نیاوران`,
      description: `آپارتمان ${s.bedrooms} خوابه، طبقه‌ی ${s.floor} از ${s.totalFloors}، ${s.area} متر، سن بنا ${s.age} سال در محله‌ی نیاوران. (این آگهی نمونه‌ی آزمایشی برای نمایش سایت است و ملک واقعی نیست.)`,
      kind: "apartment" as const, transaction: "SALE" as const, city: "تهران", neighborhood: "نیاوران", district: NB.district,
      address: null, lat, lng, approxLat: approx.lat, approxLng: approx.lng,
      area: s.area, bedrooms: s.bedrooms, floor: s.floor, totalFloors: s.totalFloors, age: s.age,
      price: BigInt(s.area * s.unit), amenities: ["parking", "elevator"],
      status: "PUBLISHED" as const, publishedAt,
    };
    await prisma.property.upsert({ where: { id: s.id }, update: data, create: { id: s.id, ...data, createdAt: publishedAt } });
    await prisma.propertyImage.upsert({
      where: { storageKey: `${s.id}-0` }, update: {},
      create: { propertyId: s.id, storageKey: `${s.id}-0`, url: s.image, sortOrder: 0, mime: "image/jpeg", size: 0 },
    });
  }
  console.log(`انجام شد: ${SAMPLES.length} آگهی نمونه‌ی منتشرشده در نیاوران. برای حذف: npm run db:seed -- --remove`);
}

(process.argv.includes("--remove") ? remove() : seed())
  .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
