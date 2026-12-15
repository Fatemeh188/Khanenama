import test from "node:test";
import assert from "node:assert/strict";
import { findDuplicates } from "./duplicates.ts";

const b = { neighborhood: "A", kind: "apartment", transaction: "SALE", area: 100, bedrooms: 2, floor: 3, price: 1e9, monthlyRent: null, deposit: null } as const;
const mk = (id: string, o: object = {}) => ({ ...b, id, ...o }) as never;

test("duplicates: near-identical attributes match, others don't", () => {
  const subject = mk("s");
  const hit = mk("a", { area: 103, price: 1.03e9 });
  const far = mk("b", { area: 120 });
  const otherNb = mk("c", { neighborhood: "B" });
  const otherFloor = mk("d", { floor: 5 });
  const res = findDuplicates(subject, [hit, far, otherNb, otherFloor, subject]);
  assert.deepEqual(res.map((x: { id: string }) => x.id), ["a"]);
});
test("duplicates: missing value never matches; rent uses monthlyRent", () => {
  assert.deepEqual(findDuplicates(mk("s", { price: null }), [mk("a")]), []);
  const r = { transaction: "RENT", price: null, monthlyRent: 20 } as const;
  assert.equal(findDuplicates(mk("s", r), [mk("a", { ...r, monthlyRent: 20.5 })]).length, 1);
});
