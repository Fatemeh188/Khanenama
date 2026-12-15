import test from "node:test";
import assert from "node:assert/strict";
import { QaService, MAX_PER_DAY, MAX_PENDING } from "./service.ts";
import { InMemoryQuestionStore } from "./memory-store.ts";
import { containsContactInfo } from "./filter.ts";
import type { User } from "../auth/types.ts";

const u = (id: string, roles: string[] = ["USER"]): User => ({ id, status: "ACTIVE", name: id, roles } as unknown as User);
const PROPS = { p1: { id: "p1", title: "آپارتمان", ownerId: "owner", status: "PUBLISHED" }, p2: { id: "p2", title: "پیش‌نویس", ownerId: "owner", status: "DRAFT" } } as Record<string, { id: string; title: string; ownerId: string; status: string }>;
function setup() {
  const notes: Array<{ userId: string; title: string }> = [];
  const svc = new QaService({ store: new InMemoryQuestionStore(), notifications: { notify: async (n) => { notes.push(n); return {} as never; } }, lookupProperty: async (id) => PROPS[id] ?? null });
  return { svc, notes };
}
const Q = "آیا پارکینگ اختصاصی دارد؟";

test("contact-info filter catches phones (any digits/separators), links, handles; allows normal text", () => {
  for (const t of ["تماس 09123456789", "۰۹۱۲ ۳۴۵ ۶۷۸۹", "0912-345-6789", "با من در تلگرام صحبت کنید", "site.ir را ببینید", "mail me a@b.com", "@myid بزن", "https://x.y"]) assert.equal(containsContactInfo(t), true, t);
  for (const t of [Q, "طبقه ۳ از ۵ است و ۲ خواب دارد", "متراژ ۹۰ متر و سن بنا ۱۲ سال؟", "قیمت ۱۲ میلیارد قابل مذاکره است؟"]) assert.equal(containsContactInfo(t), false, t);
});

test("ask: validation, state, self, contact info, dedupe, limits", async () => {
  const { svc } = setup();
  await assert.rejects(svc.ask(null, "p1", Q), { code: "UNAUTHENTICATED" });
  await assert.rejects(svc.ask(u("a"), "p1", "کوتاه"), { code: "VALIDATION" });
  await assert.rejects(svc.ask(u("a"), "p1", "زنگ بزن 09121234567 لطفا"), { code: "VALIDATION" });
  await assert.rejects(svc.ask(u("a"), "p2", Q), { code: "NOT_FOUND" });
  await assert.rejects(svc.ask(u("owner"), "p1", Q), { code: "CONFLICT" });
  await svc.ask(u("a"), "p1", Q);
  await assert.rejects(svc.ask(u("a"), "p1", Q), { code: "CONFLICT" });
  for (let i = 1; i < MAX_PENDING; i++) await svc.ask(u("a"), "p1", `${Q} مورد ${"x".repeat(i)}`);
  await assert.rejects(svc.ask(u("a"), "p1", "پرسش دیگر درباره‌ی ملک"), { code: "LIMIT" });
  assert.ok(MAX_PER_DAY >= MAX_PENDING);
});

test("pending questions are hidden until a moderator approves; owner notified once approved", async () => {
  const { svc, notes } = setup();
  const q = await svc.ask(u("a"), "p1", Q);
  assert.equal((await svc.listPublished("p1")).length, 0);
  await assert.rejects(svc.moderate(u("a"), q.id, "approve"), { name: "ForbiddenError" });
  await assert.rejects(svc.answer(u("owner"), q.id, "بله"), { code: "NOT_FOUND" });
  await svc.moderate(u("mod", ["MODERATOR"]), q.id, "approve");
  assert.equal((await svc.listPublished("p1")).length, 1);
  assert.equal(notes.at(-1)?.userId, "owner");
  await assert.rejects(svc.moderate(u("mod", ["MODERATOR"]), q.id, "approve"), { code: "CONFLICT" });
});

test("reject needs a note and notifies asker; rejected never shown", async () => {
  const { svc, notes } = setup();
  const q = await svc.ask(u("a"), "p1", Q);
  const mod = u("mod", ["MODERATOR"]);
  await assert.rejects(svc.moderate(mod, q.id, "reject"), { code: "VALIDATION" });
  await svc.moderate(mod, q.id, "reject", "نامرتبط");
  assert.equal(notes.at(-1)?.userId, "a");
  assert.equal((await svc.listPublished("p1")).length, 0);
});

test("answer: only the owner, only published, no contact info; first answer notifies asker", async () => {
  const { svc, notes } = setup();
  const q = await svc.ask(u("a"), "p1", Q);
  await svc.moderate(u("mod", ["MODERATOR"]), q.id, "approve");
  await assert.rejects(svc.answer(u("evil"), q.id, "بله"), { code: "NOT_FOUND" });
  await assert.rejects(svc.answer(u("owner"), q.id, "  "), { code: "VALIDATION" });
  await assert.rejects(svc.answer(u("owner"), q.id, "زنگ بزنید 09121234567"), { code: "VALIDATION" });
  await svc.answer(u("owner"), q.id, "بله، یک پارکینگ دارد.");
  assert.equal(notes.at(-1)?.userId, "a");
  const n = notes.length;
  await svc.answer(u("owner"), q.id, "بله، پارکینگ اختصاصی و انباری.");
  assert.equal(notes.length, n);
  assert.match((await svc.listPublished("p1"))[0]!.answer ?? "", /انباری/);
});
