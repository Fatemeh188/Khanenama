import type { Prisma } from "@prisma/client";
import { prisma } from "../auth/prisma-store";
import type { SavedFilters, SavedSearch, SavedSearchStore, SearchBasePath } from "./types";

type Row = Prisma.SavedSearchGetPayload<Record<string, never>>;
const toModel = (r: Row): SavedSearch => ({ id: r.id, userId: r.userId, name: r.name, basePath: r.basePath as SearchBasePath, filters: r.filters as unknown as SavedFilters, createdAt: r.createdAt, lastCheckedAt: r.lastCheckedAt });

/** ⚠️ در محیط ساخت اجرا نشده؛ پس از db push تأیید شود. */
export class PrismaSavedSearchStore implements SavedSearchStore {
  async create(s: Omit<SavedSearch, "id">) {
    return toModel(await prisma.savedSearch.create({ data: { userId: s.userId, name: s.name, basePath: s.basePath, filters: s.filters as unknown as Prisma.InputJsonValue, createdAt: s.createdAt, lastCheckedAt: s.lastCheckedAt } }));
  }
  async listByUser(userId: string) { return (await prisma.savedSearch.findMany({ where: { userId }, orderBy: { createdAt: "desc" } })).map(toModel); }
  countByUser(userId: string) { return prisma.savedSearch.count({ where: { userId } }); }
  async delete(userId: string, id: string) { return (await prisma.savedSearch.deleteMany({ where: { id, userId } })).count === 1; }
  async listAll(limit: number) { return (await prisma.savedSearch.findMany({ take: limit, orderBy: { lastCheckedAt: "asc" } })).map(toModel); }
  async markChecked(ids: string[], at: Date) { if (ids.length) await prisma.savedSearch.updateMany({ where: { id: { in: ids } }, data: { lastCheckedAt: at } }); }
}
