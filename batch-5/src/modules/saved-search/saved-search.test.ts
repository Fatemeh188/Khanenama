import test from "node:test";
import assert from "node:assert/strict";
import { SavedSearchService, MAX_SAVED_SEARCHES, type AlertCandidate } from "./service.ts";
import { InMemorySavedSearchStore } from "./memory-store.ts";
import { filtersToHref, normalizeFilters, sanitizeParams } from "./filters.ts";
import { parseListingParams } from "../../lib/listing-query.ts";
import { DEMO_PROPERTIES } from "../../data/demo/properties.ts";
import type { User } from "../auth/types.ts";

const u = (id: string): User => ({ id, status: "ACTIVE" } as unknown as User);
let clock = new Date("2026-01-01T00:00:00Z");
const mk = () => new SavedSearchService({ store: new InMemorySavedSearchStore(), now: () => clock });

test("save: requires login, valid basePath and a real filter", async () => {
  const s = mk();
  await assert.rejects(s.save(null, "/buy", { kind: "apartment" }), { code: "UNAUTHENTICATED" });
  await assert.rejects(s.save(u("a"), "/evil", { kind: "apartment" }), { code: "VALIDATION" });
  await assert.rejects(s.save(u("a"), "/buy", {}), { code: "VALIDATION" });
  await assert.rejects(s.save(u("a"), "/buy", { sort: "newest", page: "3" }), { code: "VALIDATION" });
});

test("save: dedupes, limits, and isolates users", async () => {
  const s = mk();
  const first = await s.save(u("a"), "/buy", { neighborhood: "نیاوران" });
  assert.match(first.name, /خرید/);
  await assert.rejects(s.save(u("a"), "/buy", { neighborhood: "نیاوران", page: "2" }), { code: "CONFLICT" });
  await s.save(u("b"), "/buy", { neighborhood: "نیاوران" });
  for (let i = 1; i < MAX_SAVED_SEARCHES; i++) await s.save(u("a"), "/buy", { minArea: String(40 + i) });
  await assert.rejects(s.save(u("a"), "/buy", { minArea: "999" }), { code: "LIMIT" });
  assert.equal((await s.list(u("b"))).length, 1);
});

test("remove: IDOR gives NOT_FOUND", async () => {
  const s = mk();
  const a = await s.save(u("a"), "/rent", { kind: "apartment" });
  await assert.rejects(s.remove(u("b"), a.id), { code: "NOT_FOUND" });
  await s.remove(u("a"), a.id);
  assert.equal((await s.list(u("a"))).length, 0);
});

test("sanitizeParams drops junk and bounds size", () => {
  const r = sanitizeParams({ a: "x".repeat(500), b: [1, "ok"], c: { d: 1 }, e: 5 });
  assert.equal((r.a as string).length, 200);
  assert.deepEqual(r.b, ["ok"]);
  assert.equal("c" in r, false);
  assert.deepEqual(sanitizeParams("str"), {});
});

test("type param cannot move a /buy search out of SALE", () => {
  assert.deepEqual(normalizeFilters("/buy", { type: "full", kind: "apartment" }).transactions, ["SALE"]);
});

test("filtersToHref round-trips through parseListingParams", () => {
  const f = normalizeFilters("/rent", { neighborhood: "نیاوران", kind: "apartment", minPrice: "5", maxArea: "120", bedrooms: "2", type: "full" });
  const href = filtersToHref("/rent", f);
  assert.ok(href.startsWith("/rent?"));
  const sp = Object.fromEntries(new URL(href, "http://x").searchParams.entries());
  const back = parseListingParams(sp, { transactions: ["RENT", "FULL_DEPOSIT"] });
  assert.equal(back.neighborhood, f.neighborhood);
  assert.equal(back.minPrice, f.minPrice);
  assert.equal(back.maxArea, f.maxArea);
  assert.deepEqual(back.transactions, f.transactions);
});

test("runAlerts: notifies once per search for new matches, skips own and old, then marks checked", async () => {
  const s = mk();
  const sale = DEMO_PROPERTIES.filter((p) => p.transaction === "SALE");
  const target = sale[0]!;
  await s.save(u("buyer"), "/buy", { neighborhood: target.neighborhood });
  clock = new Date("2026-01-02T00:00:00Z");
  const cands: AlertCandidate[] = sale.filter((p) => p.neighborhood === target.neighborhood).map((p) => ({ listing: p, publishedAt: new Date("2026-01-01T12:00:00Z"), ownerId: "seller" }));
  assert.ok(cands.length >= 1);
  cands.push({ listing: target, publishedAt: new Date("2025-12-01T00:00:00Z"), ownerId: "seller" });
  const sent: string[] = [];
  const r1 = await s.runAlerts(cands, async (n) => { sent.push(n.href); });
  assert.equal(r1.notified, 1);
  assert.equal(sent.length, 1);
  assert.ok(sent[0]!.startsWith("/buy?"));
  const r2 = await s.runAlerts(cands, async () => { sent.push("again"); });
  assert.equal(r2.notified, 0);
  // آگهی خود کاربر
  clock = new Date("2026-01-01T00:00:00Z");
  const s2 = mk();
  await s2.save(u("owner"), "/buy", { neighborhood: target.neighborhood });
  clock = new Date("2026-01-02T00:00:00Z");
  const r3 = await s2.runAlerts(cands.map((c) => ({ ...c, ownerId: "owner" })), async () => { throw new Error("should not notify"); });
  assert.equal(r3.notified, 0);
});

test("runAlerts: a failing notify does not stop others", async () => {
  clock = new Date("2026-01-01T00:00:00Z");
  const s = mk();
  const target = DEMO_PROPERTIES.find((p) => p.transaction === "SALE")!;
  await s.save(u("a"), "/buy", { neighborhood: target.neighborhood });
  await s.save(u("b"), "/buy", { neighborhood: target.neighborhood });
  clock = new Date("2026-01-02T00:00:00Z");
  let n = 0;
  const r = await s.runAlerts([{ listing: target, publishedAt: new Date("2026-01-01T12:00:00Z"), ownerId: "x" }], async () => { if (n++ === 0) throw new Error("boom"); });
  assert.equal(r.notified, 1);
});
