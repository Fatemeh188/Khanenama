import { test } from "node:test";
import assert from "node:assert/strict";
import { PropertyService } from "./property/service.ts";
import { InMemoryPropertyStore, InMemoryStorage } from "./property/memory-store.ts";
import { PropertyError, type Property } from "./property/types.ts";
import { ReportService, MAX_REPORTS_PER_DAY } from "./report/service.ts";
import { InMemoryReportStore } from "./report/memory-store.ts";
import { ReportError } from "./report/types.ts";
import { AgentApplicationService } from "./agent/service.ts";
import { InMemoryAgentStore } from "./agent/memory-store.ts";
import { validateAgentInput } from "./agent/validation.ts";
import { AgentError } from "./agent/types.ts";
import { ForbiddenError } from "./rbac/permissions.ts";
import type { Role, User } from "./auth/types.ts";

const SECRET = "test-secret-test-secret-test-secret-1234";
const user = (id: string, roles: Role[] = ["USER"]): User => ({ id, phone: "+989120000000", name: null, status: "ACTIVE", roles, createdAt: new Date(0) });
const owner = user("owner1", ["USER", "OWNER"]);
const mod = user("mod1", ["MODERATOR"]);
const admin = user("admin1", ["ADMIN"]);
const buyer = user("buyer1");

const form = {
  title: "آپارتمان نوساز در سعادت‌آباد", description: "آپارتمان دو خوابه با نور عالی و دسترسی آسان به مترو و پارکینگ.", kind: "apartment", transaction: "SALE",
  neighborhood: "سعادت‌آباد", area: "120", bedrooms: "2", age: "3", price: "12500000000", address: "خیابان فرضی ۱۲",
};
type Dec = [string, string, string | null];

async function setup() {
  const decisions: Dec[] = [];
  const store = new InMemoryPropertyStore();
  const svc = new PropertyService({ store, storage: new InMemoryStorage(), secret: SECRET, processImage: async (b) => ({ data: b, mime: "image/webp" }), onDecision: async (p, d, n) => { decisions.push([p.id, d, n]); } });
  const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)]);
  async function submitted(who = owner): Promise<Property> {
    const p = await svc.create(who, form);
    await svc.addImage(who, p.id, JPEG);
    return svc.submit(who, p.id);
  }
  return { svc, decisions, submitted };
}
const pcode = (p: Promise<unknown>, c: string) => assert.rejects(p, (e: unknown) => e instanceof PropertyError && e.code === c);

test("صف بررسی: فقط ناظر؛ فقط SUBMITTED؛ قدیمی‌ترین اول؛ با آدرس کامل", async () => {
  const { svc, submitted } = await setup();
  const a = await submitted();
  await svc.create(owner, form); // پیش‌نویس: در صف نیست
  await assert.rejects(svc.listForModeration(owner), ForbiddenError);
  await assert.rejects(svc.listForModeration(admin), ForbiddenError); // مدیر ≠ ناظر
  const q = await svc.listForModeration(mod);
  assert.deepEqual(q.map((p) => p.id), [a.id]);
  assert.equal(q[0]!.address, "خیابان فرضی ۱۲");
});

test("تصمیم ناظر اعلان‌دهنده است (onDecision)؛ رد بدون توضیح پذیرفته نمی‌شود", async () => {
  const { svc, decisions, submitted } = await setup();
  const p = await submitted();
  await pcode(svc.moderate(mod, p.id, "reject"), "VALIDATION");
  assert.equal(decisions.length, 0);
  await svc.moderate(mod, p.id, "needs-info", "عکس‌ها را واضح‌تر بگذارید");
  assert.deepEqual(decisions[0], [p.id, "needs-info", "عکس‌ها را واضح‌تر بگذارید"]);
  await svc.submit(owner, p.id);
  await svc.moderate(mod, p.id, "approve");
  assert.equal(decisions[1]![1], "approve");
  assert.equal((await svc.listPublished()).length, 1);
});

test("شکست onDecision تصمیم ناظر را خراب نمی‌کند", async () => {
  const store = new InMemoryPropertyStore();
  const svc = new PropertyService({ store, storage: new InMemoryStorage(), secret: SECRET, processImage: async (b) => ({ data: b, mime: "image/webp" }), onDecision: async () => { throw new Error("notify down"); } });
  const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)]);
  const p = await svc.create(owner, form);
  await svc.addImage(owner, p.id, JPEG);
  await svc.submit(owner, p.id);
  assert.equal((await svc.moderate(mod, p.id, "approve")).status, "PUBLISHED");
});

test("takeDown: فقط ناظر، فقط منتشرشده، با توضیح؛ آگهی از فهرست عمومی خارج می‌شود", async () => {
  const { svc, decisions, submitted } = await setup();
  const p = await submitted();
  await pcode(svc.takeDown(mod, p.id, "x"), "CONFLICT"); // هنوز منتشر نشده
  await svc.moderate(mod, p.id, "approve");
  await assert.rejects(svc.takeDown(owner, p.id, "x"), ForbiddenError);
  await pcode(svc.takeDown(mod, p.id, "  "), "VALIDATION");
  const t = await svc.takeDown(mod, p.id, "اطلاعات نادرست");
  assert.equal(t.status, "REJECTED");
  assert.equal(t.publishedAt, null);
  assert.equal((await svc.listPublished()).length, 0);
  assert.equal(decisions.at(-1)![1], "take-down");
  // مالک می‌تواند اصلاح و دوباره ارسال کند
  assert.equal((await svc.submit(owner, p.id)).status, "SUBMITTED");
});

test("listPublishedByOwner: فقط منتشرشده‌های همان مالک و بدون داده‌ی خصوصی", async () => {
  const { svc, submitted } = await setup();
  const a = await submitted();
  await svc.moderate(mod, a.id, "approve");
  const o2 = user("owner2", ["USER", "OWNER"]);
  const b = await submitted(o2);
  await svc.moderate(mod, b.id, "approve");
  const list = await svc.listPublishedByOwner("owner1");
  assert.deepEqual(list.map((p) => p.id), [a.id]);
  assert.equal(list[0]!.address, null);
  assert.equal(list[0]!.ownerId, "");
});

// ─── گزارش تخلف ───
async function reportSetup() {
  const { svc, submitted } = await setup();
  const p = await submitted();
  await svc.moderate(mod, p.id, "approve");
  const notes: Array<{ userId: string; type: string }> = [];
  let t = Date.parse("2026-11-05T10:00:00Z");
  const reports = new ReportService({
    store: new InMemoryReportStore(),
    lookupProperty: (id) => svc.getRef(id),
    takeDown: async (m, id, note) => { await svc.takeDown(m, id, note); },
    notify: async (n) => { notes.push(n); },
    now: () => new Date(t),
  });
  return { svc, reports, p, notes, advance: (ms: number) => { t += ms; } };
}
const rcode = (p: Promise<unknown>, c: string) => assert.rejects(p, (e: unknown) => e instanceof ReportError && e.code === c);

test("گزارش: ورود، دلیل معتبر، «سایر» با توضیح، آگهی خود، تکراری باز، سقف روزانه", async () => {
  const { reports, p, advance } = await reportSetup();
  await rcode(reports.submit(null, p.id, "SPAM"), "UNAUTHENTICATED");
  await rcode(reports.submit(buyer, p.id, "bogus"), "VALIDATION");
  await rcode(reports.submit(buyer, p.id, "OTHER", "کوتاه"), "VALIDATION");
  await rcode(reports.submit(owner, p.id, "SPAM"), "CONFLICT");
  await rcode(reports.submit(buyer, "nope", "SPAM"), "NOT_FOUND");
  await reports.submit(buyer, p.id, "FAKE", "  عکس‌ها مال ملک دیگری است  ");
  await rcode(reports.submit(buyer, p.id, "SPAM"), "CONFLICT");
  assert.equal(MAX_REPORTS_PER_DAY, 10);
  advance(1000);
});

test("رسیدگی به گزارش: فقط ناظر (report:handle)؛ مدیر نه", async () => {
  const { reports, p } = await reportSetup();
  const r = await reports.submit(buyer, p.id, "FAKE");
  await assert.rejects(reports.listOpen(buyer), ForbiddenError);
  await assert.rejects(reports.listOpen(admin), ForbiddenError);
  assert.equal((await reports.listOpen(mod)).length, 1);
  await assert.rejects(reports.handle(admin, r.id, "dismiss"), ForbiddenError);
});

test("dismiss/resolve گزارش را می‌بندد و گزارش‌دهنده اعلان می‌گیرد؛ دوباره رسیدگی نمی‌شود", async () => {
  const { reports, p, notes } = await reportSetup();
  const r = await reports.submit(buyer, p.id, "SPAM");
  const d = await reports.handle(mod, r.id, "dismiss", "بی‌پایه");
  assert.equal(d.status, "DISMISSED");
  assert.equal(notes.at(-1)!.userId, "buyer1");
  await rcode(reports.handle(mod, r.id, "resolve"), "CONFLICT");
  await rcode(reports.handle(mod, "nope", "resolve"), "NOT_FOUND");
  await rcode(reports.handle(mod, r.id, "maybe"), "VALIDATION");
});

test("take-down: توضیح لازم؛ آگهی جمع و همه‌ی گزارش‌های باز همان آگهی بسته می‌شود", async () => {
  const { svc, reports, p } = await reportSetup();
  const b2 = user("buyer2");
  const r1 = await reports.submit(buyer, p.id, "FAKE");
  await reports.submit(b2, p.id, "SPAM");
  await rcode(reports.handle(mod, r1.id, "take-down"), "VALIDATION");
  const done = await reports.handle(mod, r1.id, "take-down", "آگهی جعلی بود");
  assert.equal(done.status, "RESOLVED");
  assert.equal((await reports.listOpen(mod)).length, 0);
  assert.equal((await svc.listPublished()).length, 0);
});

test("take-down وقتی آگهی دیگر منتشرشده نیست، خطا می‌دهد و گزارش باز می‌ماند", async () => {
  const { svc, reports, p } = await reportSetup();
  const r = await reports.submit(buyer, p.id, "FAKE");
  await svc.takeDown(mod, p.id, "پیش‌تر جمع شد");
  await pcode(reports.handle(mod, r.id, "take-down", "n"), "CONFLICT");
  assert.equal((await reports.listOpen(mod)).length, 1);
});

// ─── مشاور ───
const agentForm = { displayName: "نگین احمدی", agency: "املاک نمونه", bio: "مشاور املاک با ده سال تجربه در شمال تهران.", experienceYears: "۱۰", neighborhoods: ["نیاوران", "تجریش", "x"], services: ["sale", "rent", "hack"], licenseNo: "ab-۱۲۳۴" };

function agentSetup() {
  const granted: string[] = [];
  const notes: string[] = [];
  const svc = new AgentApplicationService({ store: new InMemoryAgentStore(), grantAgentRole: async (id) => { granted.push(id); }, countPublished: async () => 3, notify: async (n) => { notes.push(n.type); } });
  return { svc, granted, notes };
}
const acode = (p: Promise<unknown>, c: string) => assert.rejects(p, (e: unknown) => e instanceof AgentError && e.code === c);

test("اعتبارسنجی مشاور: پاک‌سازی لیست‌ها، ارقام فارسی و پروانه‌ی بزرگ‌حرف", () => {
  const r = validateAgentInput(agentForm);
  assert.ok(r.ok);
  if (r.ok) {
    assert.deepEqual(r.value.neighborhoods, ["نیاوران", "تجریش"]);
    assert.deepEqual(r.value.services, ["sale", "rent"]);
    assert.equal(r.value.licenseNo, "AB-1234");
    assert.equal(r.value.experienceYears, 10);
  }
  const bad = validateAgentInput({ displayName: "ا", bio: "کوتاه", experienceYears: "-1", neighborhoods: [], services: [], licenseNo: "a" });
  assert.ok(!bad.ok);
  if (!bad.ok) for (const k of ["displayName", "bio", "experienceYears", "neighborhoods", "services", "licenseNo"]) assert.ok(bad.errors[k], k);
});

test("درخواست مشاور: PENDING، نقش داده نمی‌شود و در فهرست عمومی نیست", async () => {
  const { svc, granted } = agentSetup();
  await acode(svc.apply(null, agentForm), "UNAUTHENTICATED");
  const p = await svc.apply(buyer, agentForm);
  assert.equal(p.status, "PENDING");
  assert.equal(granted.length, 0);
  assert.equal((await svc.listPublic()).length, 0);
  assert.equal(await svc.getPublic(p.id), null);
});

test("تأیید ناظر: نقش AGENT داده می‌شود، در فهرست عمومی بدون پروانه/شناسه‌ی کاربر", async () => {
  const { svc, granted, notes } = agentSetup();
  await svc.apply(buyer, agentForm);
  await assert.rejects(svc.listPending(buyer), ForbiddenError);
  await assert.rejects(svc.listPending(admin), ForbiddenError);
  const pending = await svc.listPending(mod);
  assert.equal(pending[0]!.licenseNo, "AB-1234"); // ناظر پروانه را می‌بیند
  await assert.rejects(svc.decide(buyer, "buyer1", "verify"), ForbiddenError);
  await svc.decide(mod, "buyer1", "verify");
  assert.deepEqual(granted, ["buyer1"]);
  assert.deepEqual(notes, ["agent.verify"]);
  const pub = await svc.listPublic();
  assert.equal(pub.length, 1);
  assert.equal(pub[0]!.activeListings, 3);
  const json = JSON.stringify(pub);
  assert.equal(json.includes("AB-1234"), false);
  assert.equal(json.includes("buyer1"), false);
  await acode(svc.decide(mod, "buyer1", "verify"), "CONFLICT");
});

test("رد مشاور: توضیح اجباری؛ بازارسال ممکن؛ خود-تأییدی ممنوع", async () => {
  const { svc, granted } = agentSetup();
  await svc.apply(buyer, agentForm);
  await acode(svc.decide(mod, "buyer1", "reject"), "VALIDATION");
  await svc.decide(mod, "buyer1", "reject", "پروانه خوانا نیست");
  assert.equal((await svc.getMine(buyer))!.status, "REJECTED");
  assert.equal(granted.length, 0);
  assert.equal((await svc.apply(buyer, agentForm)).status, "PENDING");
  const modAgent = user("mod2", ["MODERATOR"]);
  await svc.apply(modAgent, agentForm);
  await acode(svc.decide(modAgent, "mod2", "verify"), "CONFLICT");
  await acode(svc.decide(mod, "nobody", "verify"), "NOT_FOUND");
});

test("مشاور تأییدشده: ویرایش معرفی بدون تأیید مجدد؛ تغییر نام/پروانه ⇒ دوباره در انتظار", async () => {
  const { svc } = agentSetup();
  await svc.apply(buyer, agentForm);
  await svc.decide(mod, "buyer1", "verify");
  const e = await svc.apply(buyer, { ...agentForm, bio: "معرفی تازه‌ی من با جزئیات بیشتر درباره‌ی تخصص‌ها." });
  assert.equal(e.status, "VERIFIED");
  assert.equal(e.bio.startsWith("معرفی تازه"), true);
  const c = await svc.apply(buyer, { ...agentForm, licenseNo: "ZZ-9999" });
  assert.equal(c.status, "PENDING");
  assert.equal((await svc.listPublic()).length, 0);
});

test("toDemoAgent: بدون عکس/امتیاز و فقط فیلدهای عمومی", async () => {
  const { toDemoAgent } = await import("./agent/public.ts");
  const d = toDemoAgent({ id: "a1", displayName: "نگین", agency: null, bio: "b".repeat(30), experienceYears: 5, neighborhoods: ["نیاوران"], services: ["sale"], activeListings: 2 });
  assert.equal(d.agency, "مشاور مستقل");
  assert.equal(d.reviewCount, 0);
  assert.equal(d.photo, "");
  assert.equal(d.verified, true);
  assert.equal(d.activeListings, 2);
});
