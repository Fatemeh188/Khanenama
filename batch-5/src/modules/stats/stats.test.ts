import { test } from "node:test";
import assert from "node:assert/strict";
import { StatsService, addDays, isBot, tehranDay } from "./service.ts";
import { InMemoryStatsStore } from "./memory-store.ts";
import type { User } from "../auth/types.ts";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120";
const user = (id: string): User => ({ id, phone: "+989120000000", name: null, status: "ACTIVE", roles: ["OWNER"], createdAt: new Date() });

test("روز تهران: ۲۰:۳۰ UTC می‌شود روز بعد", () => {
  assert.equal(tehranDay(new Date("2026-03-10T20:29:00Z")), "2026-03-10");
  assert.equal(tehranDay(new Date("2026-03-10T20:30:00Z")), "2026-03-11");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
});
test("خزنده و UA خالی بازدید حساب نمی‌شود", () => {
  assert.ok(isBot("Googlebot/2.1") && isBot("WhatsApp/2.0") && isBot(null) && isBot("") && isBot("curl/8.0"));
  assert.ok(!isBot(UA));
});
test("بازدید مالک و خزنده شمرده نمی‌شود؛ مهمان و کاربر دیگر شمرده می‌شود", async () => {
  const store = new InMemoryStatsStore();
  const s = new StatsService(store, () => new Date("2026-03-10T10:00:00Z"));
  assert.equal(await s.recordView({ propertyId: "p", ownerId: "o", viewer: user("o"), userAgent: UA }), false);
  assert.equal(await s.recordView({ propertyId: "p", ownerId: "o", viewer: null, userAgent: "Googlebot" }), false);
  assert.equal(await s.recordView({ propertyId: "p", ownerId: "o", viewer: null, userAgent: UA }), true);
  assert.equal(await s.recordView({ propertyId: "p", ownerId: "o", viewer: user("x"), userAgent: UA }), true);
  assert.equal((await store.totals(["p"])).p, 2);
});
test("آمار مالک: ۷/۳۰ روز، مجموع، ۱۴ روز با صفر برای روزهای خالی", async () => {
  const store = new InMemoryStatsStore();
  const now = new Date("2026-03-20T10:00:00Z"); // ۲۰ مارس
  const s = new StatsService(store, () => now);
  for (const [day, n] of [["2026-03-20", 3], ["2026-03-15", 2], ["2026-03-10", 4], ["2026-02-10", 5]] as const) for (let i = 0; i < n; i++) await store.increment("p", day);
  const st = await s.ownerStats(user("o"), "o", "p");
  assert.equal(st.last14.length, 14);
  assert.equal(st.last14.at(-1)!.day, "2026-03-20");
  assert.equal(st.last14.at(-1)!.views, 3);
  assert.equal(st.last14[0]!.day, "2026-03-07");
  assert.equal(st.views7, 5);      // ۱۴ تا ۲۰ مارس: ۳+۲
  assert.equal(st.views30, 9);     // از ۲۰ فوریه: ۳+۲+۴
  assert.equal(st.total, 14);
});
test("آمار فقط برای مالک", async () => {
  const s = new StatsService(new InMemoryStatsStore());
  await assert.rejects(s.ownerStats(user("x"), "o", "p"));
});
test("شکست ذخیره‌ساز صفحه را خراب نمی‌کند", async () => {
  const bad = { increment: async () => { throw new Error("db"); }, series: async () => [], sumSince: async () => ({}), totals: async () => ({}) };
  assert.equal(await new StatsService(bad).recordView({ propertyId: "p", ownerId: "o", viewer: null, userAgent: UA }), false);
});
