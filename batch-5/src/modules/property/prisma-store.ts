import type { Prisma } from "@prisma/client";
import { prisma } from "../auth/prisma-store";
import type { Amenity, NewProperty, Property, PropertyImage, PropertyStore, PropertyStatus } from "./types";

type Row = Prisma.PropertyGetPayload<{ include: { images: true } }>;
const num = (v: bigint | null) => (v === null ? null : Number(v)); // حداکثر ۱۰^۱۳ < ۲^۵۳؛ تبدیل ایمن
const big = (v: number | null | undefined) => (v === null || v === undefined ? null : BigInt(Math.round(v)));

const toProperty = (r: Row): Property => ({
  id: r.id, ownerId: r.ownerId, title: r.title, description: r.description, kind: r.kind, transaction: r.transaction,
  city: r.city, neighborhood: r.neighborhood, district: r.district, address: r.address, videoUrl: r.videoUrl, lat: r.lat, lng: r.lng,
  approxLat: r.approxLat, approxLng: r.approxLng, area: r.area, bedrooms: r.bedrooms, floor: r.floor, totalFloors: r.totalFloors,
  age: r.age, price: num(r.price), deposit: num(r.deposit), monthlyRent: num(r.monthlyRent), amenities: r.amenities as Amenity[],
  status: r.status, moderationNote: r.moderationNote, createdAt: r.createdAt, updatedAt: r.updatedAt, publishedAt: r.publishedAt,
  images: [...r.images].sort((a, b) => a.sortOrder - b.sortOrder),
});

const include = { images: true } satisfies Prisma.PropertyInclude;

/** پیاده‌سازی Postgres. ⚠️ در محیط ساخت اجرا/تایپ‌چک نشده؛ پس از `npm install` و migrate تأیید شود. */
export class PrismaPropertyStore implements PropertyStore {
  async create(d: NewProperty, now: Date) {
    const r = await prisma.property.create({
      data: {
        ownerId: d.ownerId, title: d.title, description: d.description, kind: d.kind, transaction: d.transaction, city: d.city,
        neighborhood: d.neighborhood, district: d.district, address: d.address, videoUrl: d.videoUrl, lat: d.lat, lng: d.lng, approxLat: d.approxLat, approxLng: d.approxLng,
        area: d.area, bedrooms: d.bedrooms, floor: d.floor, totalFloors: d.totalFloors, age: d.age,
        price: big(d.price), deposit: big(d.deposit), monthlyRent: big(d.monthlyRent), amenities: d.amenities,
        status: d.status, moderationNote: d.moderationNote, publishedAt: d.publishedAt ?? null, createdAt: now,
      },
      include,
    });
    return toProperty(r);
  }

  async get(id: string) {
    const r = await prisma.property.findUnique({ where: { id }, include });
    return r ? toProperty(r) : null;
  }

  async update(id: string, patch: Partial<Property>, now: Date) {
    const { images: _i, id: _id, ownerId: _o, createdAt: _c, price, deposit, monthlyRent, ...rest } = patch;
    void _i; void _id; void _o; void _c;
    try {
      const r = await prisma.property.update({
        where: { id },
        data: {
          ...rest,
          ...(price !== undefined && { price: big(price) }),
          ...(deposit !== undefined && { deposit: big(deposit) }),
          ...(monthlyRent !== undefined && { monthlyRent: big(monthlyRent) }),
          updatedAt: now,
        },
        include,
      });
      return toProperty(r);
    } catch {
      return null;
    }
  }

  async delete(id: string) {
    const r = await prisma.property.deleteMany({ where: { id } });
    return r.count === 1;
  }

  async listByOwner(ownerId: string) {
    return (await prisma.property.findMany({ where: { ownerId }, include, orderBy: { createdAt: "desc" } })).map(toProperty);
  }

  countActiveByOwner(ownerId: string) {
    return prisma.property.count({ where: { ownerId, status: { not: "EXPIRED" } } });
  }

  async countByStatus() {
    const out = { DRAFT: 0, SUBMITTED: 0, NEEDS_INFO: 0, REJECTED: 0, PUBLISHED: 0, EXPIRED: 0 };
    for (const g of await prisma.property.groupBy({ by: ["status"], _count: { _all: true } })) out[g.status as keyof typeof out] = g._count._all;
    return out;
  }

  async listPublished(limit: number) {
    return (await prisma.property.findMany({ where: { status: "PUBLISHED" }, include, orderBy: { publishedAt: "desc" }, take: limit })).map(toProperty);
  }

  async listByStatus(status: PropertyStatus, limit: number) {
    return (await prisma.property.findMany({ where: { status }, include, orderBy: { updatedAt: "asc" }, take: limit })).map(toProperty);
  }

  addImage(img: Omit<PropertyImage, "id">) {
    return prisma.propertyImage.create({ data: img });
  }

  getImage(id: string) {
    return prisma.propertyImage.findUnique({ where: { id } });
  }

  async deleteImage(id: string) {
    const r = await prisma.propertyImage.deleteMany({ where: { id } });
    return r.count === 1;
  }

  async toggleFavorite(userId: string, propertyId: string) {
    const del = await prisma.favorite.deleteMany({ where: { userId, propertyId } });
    if (del.count > 0) return false;
    await prisma.favorite.create({ data: { userId, propertyId } });
    return true;
  }

  async listFavoriteIds(userId: string) {
    return (await prisma.favorite.findMany({ where: { userId }, select: { propertyId: true } })).map((f) => f.propertyId);
  }

  async countFavoritesFor(ids: string[]) {
    const out: Record<string, number> = Object.fromEntries(ids.map((i) => [i, 0]));
    if (ids.length === 0) return out;
    for (const g of await prisma.favorite.groupBy({ by: ["propertyId"], where: { propertyId: { in: ids } }, _count: { _all: true } })) out[g.propertyId] = g._count._all;
    return out;
  }

  async listFavorites(userId: string) {
    const rows = await prisma.favorite.findMany({
      where: { userId, property: { status: "PUBLISHED" } },
      include: { property: { include } },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((f) => toProperty(f.property));
  }
}
