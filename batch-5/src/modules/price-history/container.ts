import { InMemoryPriceHistoryStore, type PriceHistoryStore } from "./index";

const g = globalThis as unknown as { __khPriceHist?: PriceHistoryStore };

export async function getPriceHistoryStore(): Promise<PriceHistoryStore> {
  if (g.__khPriceHist) return g.__khPriceHist;
  return (g.__khPriceHist = process.env.DATABASE_URL ? new (await import("./prisma-store")).PrismaPriceHistoryStore() : new InMemoryPriceHistoryStore());
}
