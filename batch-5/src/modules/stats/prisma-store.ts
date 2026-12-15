import { prisma } from "../auth/prisma-store";
import type { StatsStore } from "./types";

/** ⚠️ در محیط ساخت اجرا نشده؛ پس از migrate/db push تأیید شود. */
export class PrismaStatsStore implements StatsStore {
  async increment(propertyId: string, day: string) {
    await prisma.propertyDailyStat.upsert({
      where: { propertyId_day: { propertyId, day } },
      create: { propertyId, day, views: 1 },
      update: { views: { increment: 1 } },
    });
  }
  async series(propertyId: string, fromDay: string, toDay: string) {
    const rows = await prisma.propertyDailyStat.findMany({ where: { propertyId, day: { gte: fromDay, lte: toDay } }, orderBy: { day: "asc" } });
    return rows.map((r) => ({ day: r.day, views: r.views }));
  }
  async sumSince(ids: string[], fromDay: string) {
    const out: Record<string, number> = Object.fromEntries(ids.map((i) => [i, 0]));
    if (ids.length === 0) return out;
    for (const g of await prisma.propertyDailyStat.groupBy({ by: ["propertyId"], where: { propertyId: { in: ids }, day: { gte: fromDay } }, _sum: { views: true } })) out[g.propertyId] = g._sum.views ?? 0;
    return out;
  }
  async totals(ids: string[]) {
    const out: Record<string, number> = Object.fromEntries(ids.map((i) => [i, 0]));
    if (ids.length === 0) return out;
    for (const g of await prisma.propertyDailyStat.groupBy({ by: ["propertyId"], where: { propertyId: { in: ids } }, _sum: { views: true } })) out[g.propertyId] = g._sum.views ?? 0;
    return out;
  }
}
