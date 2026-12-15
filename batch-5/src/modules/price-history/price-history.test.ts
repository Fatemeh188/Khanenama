import test from "node:test";
import assert from "node:assert/strict";
import { InMemoryPriceHistoryStore, changePercent, primaryValue } from "./index.ts";

test("primaryValue per transaction", () => {
  const b = { price: 5, monthlyRent: 7, deposit: 9 };
  assert.equal(primaryValue({ ...b, transaction: "SALE" }), 5);
  assert.equal(primaryValue({ ...b, transaction: "RENT" }), 7);
  assert.equal(primaryValue({ ...b, transaction: "FULL_DEPOSIT" }), 9);
});
test("changePercent", () => {
  assert.equal(changePercent(100, 90), -10);
  assert.equal(changePercent(0, 10), null);
  assert.equal(changePercent(3, 4), 33.3);
});
test("store lists newest first, per property, with limit", async () => {
  const s = new InMemoryPriceHistoryStore();
  for (let i = 1; i <= 4; i++) await s.record({ propertyId: "p", at: new Date(2026, 0, i), from: i, to: i + 1 });
  await s.record({ propertyId: "q", at: new Date(2026, 0, 9), from: 1, to: 2 });
  const l = await s.list("p", 3);
  assert.equal(l.length, 3);
  assert.equal(l[0]!.from, 4);
});
