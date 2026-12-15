import test from "node:test";
import assert from "node:assert/strict";
import { AgentReviewService } from "./service.ts";
import { InMemoryAgentReviewStore } from "./memory-store.ts";
import type { User } from "../auth/types.ts";

const u = (id: string, roles: string[] = ["USER"]): User => ({ id, status: "ACTIVE", name: id, roles } as unknown as User);
function setup(visited = new Set(["buyer|agentUser"])) {
  return new AgentReviewService({ store: new InMemoryAgentReviewStore(), lookupAgent: async (id) => (id === "ag1" ? { userId: "agentUser" } : null), hasPastConfirmedVisit: async (a, b) => visited.has(`${a}|${b}`) });
}

test("submit: needs login, valid rating, real agent, not self, past visit", async () => {
  const s = setup();
  await assert.rejects(s.submit(null, "ag1", 5, "x"), { code: "UNAUTHENTICATED" });
  for (const r of [0, 6, 2.5, "abc", null]) await assert.rejects(s.submit(u("buyer"), "ag1", r, "x"), { code: "VALIDATION" });
  await assert.rejects(s.submit(u("buyer"), "nope", 5, "x"), { code: "NOT_FOUND" });
  await assert.rejects(s.submit(u("agentUser"), "ag1", 5, "x"), { code: "CONFLICT" });
  await assert.rejects(s.submit(u("stranger"), "ag1", 5, "x"), { code: "FORBIDDEN" });
});

test("submit: once per pair; eligibility reflects state; text capped", async () => {
  const s = setup();
  assert.equal(await s.eligibility(u("buyer"), "ag1"), "ok");
  assert.equal(await s.eligibility(u("stranger"), "ag1"), "no-visit");
  assert.equal(await s.eligibility(null, "ag1"), "login");
  assert.equal(await s.eligibility(u("agentUser"), "ag1"), "self");
  const r = await s.submit(u("buyer"), "ag1", "4", "y".repeat(2000));
  assert.equal(r.rating, 4);
  assert.equal(r.text.length, 600);
  assert.equal(await s.eligibility(u("buyer"), "ag1"), "already");
  await assert.rejects(s.submit(u("buyer"), "ag1", 5, "again"), { code: "CONFLICT" });
});

test("summary counts only visible; moderator can hide; others cannot", async () => {
  const visited = new Set(["b1|agentUser", "b2|agentUser"]);
  const s = setup(visited);
  const r1 = await s.submit(u("b1"), "ag1", 5, "عالی");
  await s.submit(u("b2"), "ag1", 3, "");
  assert.deepEqual(await s.summary("ag1"), { count: 2, average: 4 });
  await assert.rejects(s.setHidden(u("b1"), r1.id, true), { code: "NOT_FOUND" });
  await s.setHidden(u("mod", ["MODERATOR"]), r1.id, true);
  assert.deepEqual(await s.summary("ag1"), { count: 1, average: 3 });
  assert.equal((await s.list("ag1")).length, 1);
});
