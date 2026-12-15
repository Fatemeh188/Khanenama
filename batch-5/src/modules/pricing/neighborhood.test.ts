import test from "node:test";
import assert from "node:assert/strict";
import { neighborhoodReport } from "./neighborhood.ts";
import type { PricedListing } from "./types.ts";

const l = (id: string, nb: string, o: Partial<PricedListing> = {}): PricedListing => ({ id, transaction: "SALE", kind: "apartment", neighborhood: nb, district: 1, area: 100, bedrooms: 2, age: 5, value: 1_000_000_000, publishedAt: null, ...o });

test("report: medians need MIN_BUCKET, counts are per transaction", () => {
  const all = [l("1", "A"), l("2", "A", { value: 2e9 }), l("3", "A", { value: 3e9 }), l("4", "A", { transaction: "RENT", value: 20_000_000 }), l("5", "B", { value: 5e9 })];
  const r = neighborhoodReport(all, "A");
  assert.equal(r.saleCount, 3);
  assert.equal(r.rentCount, 1);
  assert.equal(r.medianSalePpm2, 20_000_000);
  assert.equal(r.medianRent, null); // فقط ۱ آگهی
  assert.equal(neighborhoodReport(all, "B").medianSalePpm2, null);
  assert.equal(r.kinds[0]?.kind, "apartment");
});
test("report: unknown neighborhood is empty, vsCityRatio computed", () => {
  const all = [l("1", "A"), l("2", "A"), l("3", "A"), l("4", "B", { value: 4e9 }), l("5", "B", { value: 4e9 }), l("6", "B", { value: 4e9 })];
  assert.equal(neighborhoodReport(all, "Z").saleCount, 0);
  const a = neighborhoodReport(all, "A");
  assert.ok(a.vsCityRatio !== null && a.vsCityRatio < 1);
});
