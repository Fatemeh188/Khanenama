import { loadListings } from "../property/listing-source";
import { isLiveData } from "../property/container";
import { InMemoryEvaluationStore, type EvaluationStore } from "./evaluation-store";
import { EvaluationService } from "./service";
import { toPriced } from "./priced";
import type { PricedListing } from "./types";

export async function loadPricedListings(): Promise<PricedListing[]> {
  return (await loadListings()).map(toPriced).filter((x): x is PricedListing => x !== null);
}

const g = globalThis as unknown as { __khEval?: EvaluationService };
export async function getEvaluationService(): Promise<EvaluationService> {
  if (g.__khEval) return g.__khEval;
  const store: EvaluationStore = isLiveData() ? new (await import("./prisma-evaluation-store")).PrismaEvaluationStore() : new InMemoryEvaluationStore();
  return (g.__khEval = new EvaluationService({ store, loadListings: loadPricedListings }));
}
