import { prisma } from "../auth/prisma-store";
import type { PriceChange, PriceHistoryStore } from "./index";

/** ⚠️ روی Postgres واقعی اجرا نشده. مبالغ BigInt در دیتابیس و number در برنامه. */
export class PrismaPriceHistoryStore implements PriceHistoryStore {
  async record(c: PriceChange) { await prisma.priceChange.create({ data: { propertyId: c.propertyId, at: c.at, fromValue: BigInt(Math.round(c.from)), toValue: BigInt(Math.round(c.to)) } }); }
  async list(propertyId: string, limit: number) {
    const rows = await prisma.priceChange.findMany({ where: { propertyId }, orderBy: { at: "desc" }, take: limit });
    return rows.map((r) => ({ propertyId: r.propertyId, at: r.at, from: Number(r.fromValue), to: Number(r.toValue) }));
  }
}
