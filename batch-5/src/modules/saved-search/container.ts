import { SavedSearchService } from "./service";
import { InMemorySavedSearchStore } from "./memory-store";
import type { SavedSearchStore } from "./types";

const g = globalThis as unknown as { __khSavedSearch?: SavedSearchService };

export async function getSavedSearchService(): Promise<SavedSearchService> {
  if (g.__khSavedSearch) return g.__khSavedSearch;
  const store: SavedSearchStore = process.env.DATABASE_URL ? new (await import("./prisma-store")).PrismaSavedSearchStore() : new InMemorySavedSearchStore();
  return (g.__khSavedSearch = new SavedSearchService({ store }));
}
