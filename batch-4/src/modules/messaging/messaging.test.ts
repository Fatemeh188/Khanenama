import test from "node:test";
import assert from "node:assert/strict";
import { MessagingService, MAX_PER_HOUR, type PropertyRef } from "./service.ts";
import { InMemoryMessagingStore } from "./memory-store.ts";
import type { User } from "../auth/types.ts";

const u = (id: string, status: "ACTIVE" | "SUSPENDED" = "ACTIVE"): User => ({ id, status, name: id } as unknown as User);
const PROPS: Record<string, PropertyRef> = { p1: { id: "p1", title: "آپارتمان", ownerId: "owner", status: "PUBLISHED" }, p2: { id: "p2", title: "پیش‌نویس", ownerId: "owner", status: "DRAFT" } };

function setup() {
  const notes: Array<{ userId: string; href?: string | null }> = [];
  let now = new Date("2026-03-01T10:00:00Z");
  const svc = new MessagingService({ store: new InMemoryMessagingStore(), notifications: { notify: async (n) => { notes.push(n); return {} as never; } }, lookupProperty: async (id) => PROPS[id] ?? null, now: () => now });
  return { svc, notes, tick: (ms: number) => { now = new Date(now.getTime() + ms); } };
}

test("start: validates auth, body, property state and self-messaging", async () => {
  const { svc } = setup();
  await assert.rejects(svc.start(null, "p1", "سلام"), { code: "UNAUTHENTICATED" });
  await assert.rejects(svc.start(u("x", "SUSPENDED"), "p1", "سلام"), { code: "UNAUTHENTICATED" });
  await assert.rejects(svc.start(u("b"), "p1", "   "), { code: "VALIDATION" });
  await assert.rejects(svc.start(u("b"), "p2", "سلام"), { code: "NOT_FOUND" });
  await assert.rejects(svc.start(u("b"), "nope", "سلام"), { code: "NOT_FOUND" });
  await assert.rejects(svc.start(u("owner"), "p1", "سلام"), { code: "CONFLICT" });
});

test("one conversation per pair; owner notified once per unread streak", async () => {
  const { svc, notes } = setup();
  const c1 = await svc.start(u("b"), "p1", "سلام");
  const c2 = await svc.start(u("b"), "p1", "ممنون");
  assert.equal(c1.id, c2.id);
  assert.equal(notes.length, 1);
  assert.equal(notes[0]!.userId, "owner");
  assert.equal(await svc.unreadCount(u("owner")), 2);
  const t = await svc.thread(u("owner"), c1.id);
  assert.equal(t.messages.length, 2);
  assert.equal(await svc.unreadCount(u("owner")), 0);
  await svc.send(u("owner"), c1.id, "جواب");
  assert.equal(notes.length, 2);
  assert.equal(notes[1]!.userId, "b");
});

test("IDOR: outsiders get NOT_FOUND on read and send", async () => {
  const { svc } = setup();
  const c = await svc.start(u("b"), "p1", "سلام");
  await assert.rejects(svc.thread(u("evil"), c.id), { code: "NOT_FOUND" });
  await assert.rejects(svc.send(u("evil"), c.id, "x"), { code: "NOT_FOUND" });
  assert.deepEqual(await svc.list(u("evil")), []);
});

test("body is cleaned and capped", async () => {
  const { svc } = setup();
  const c = await svc.start(u("b"), "p1", "a\u0000b" + "x".repeat(2000));
  const t = await svc.thread(u("b"), c.id);
  assert.equal(t.messages[0]!.body.length, 1000);
  assert.ok(!t.messages[0]!.body.includes("\u0000"));
});

test("hourly throttle, resets after an hour", async () => {
  const { svc, tick } = setup();
  const c = await svc.start(u("b"), "p1", "اول");
  for (let i = 1; i < MAX_PER_HOUR; i++) await svc.send(u("b"), c.id, `m${i}`);
  await assert.rejects(svc.send(u("b"), c.id, "بیش"), { code: "LIMIT" });
  tick(3600_001);
  await svc.send(u("b"), c.id, "حالا اوکی");
});
