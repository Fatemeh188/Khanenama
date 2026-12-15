import test from "node:test";
import assert from "node:assert/strict";
import { bestIds, pricePerSqm } from "./compare.ts";
import type { DemoProperty } from "../data/demo/types.ts";

const p = (id: string, o: Partial<DemoProperty>) => ({ id, transaction: "SALE", price: 1_000_000_000, area: 100, ...o }) as DemoProperty;

test("pricePerSqm only for sale", () => {
  assert.equal(pricePerSqm(p("a", {})), 10_000_000);
  assert.equal(pricePerSqm(p("a", { transaction: "RENT" })), null);
  assert.equal(pricePerSqm(p("a", { area: 0 })), null);
});
test("bestIds: cheapest, best per-sqm, largest; ties give none", () => {
  const r = bestIds([p("a", { price: 2e9, area: 200 }), p("b", { price: 1e9, area: 80 }), p("c", { price: 3e9, area: 150 })]);
  assert.equal(r.price, "b");
  assert.equal(r.perSqm, "a"); // 10M vs 12.5M vs 20M
  assert.equal(r.area, "a");
  assert.equal(bestIds([p("a", {}), p("b", {})]).price, null);
});
test("bestIds: mixed transactions get no price winner; single item none", () => {
  assert.equal(bestIds([p("a", {}), p("b", { transaction: "RENT", price: 5 })]).price, null);
  assert.deepEqual(bestIds([p("a", {})]), { price: null, perSqm: null, area: null });
});
