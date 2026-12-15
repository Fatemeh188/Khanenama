import { StatsService } from "./service";
import { InMemoryStatsStore } from "./memory-store";
import type { StatsStore } from "./types";

const g = globalThis as unknown as { __khStats?: StatsService };

export async function getStatsService(): Promise<StatsService> {
  if (g.__khStats) return g.__khStats;
  const store: StatsStore = process.env.DATABASE_URL ? new (await import("./prisma-store")).PrismaStatsStore() : new InMemoryStatsStore();
  return (g.__khStats = new StatsService(store));
}
