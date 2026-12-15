import { test } from "node:test";
import assert from "node:assert/strict";
import { AuthService } from "./service.ts";
import { InMemoryAuthStore } from "./memory-store.ts";
import { MockSmsProvider } from "./mock-sms.ts";
import { AuthError } from "./types.ts";
import { hashOtp, hashSessionToken, generateOtpCode, generateSessionToken } from "./crypto.ts";

const SECRET = "test-secret-test-secret-test-secret-1234";
const PHONE = "09123456789";
const E164 = "+989123456789";

function setup(start = "2026-11-05T10:00:00Z") {
  let t = new Date(start).getTime();
  const store = new InMemoryAuthStore();
  const sms = new MockSmsProvider();
  const svc = new AuthService({ store, sms, secret: SECRET, now: () => new Date(t) });
  return { store, sms, svc, advance: (sec: number) => { t += sec * 1000; } };
}
const code = (sms: MockSmsProvider) => sms.lastCode() as string;
async function rejects(p: Promise<unknown>, c: string) {
  await assert.rejects(p, (e: unknown) => e instanceof AuthError && e.code === c);
}

test("جریان کامل: درخواست → تأیید → نشست → کاربر", async () => {
  const { svc, sms } = setup();
  const r = await svc.requestOtp("۰۹۱۲۳۴۵۶۷۸۹");
  assert.equal(r.phone, E164);
  assert.match(code(sms), /^\d{6}$/);
  const { token, user } = await svc.verifyOtp(PHONE, code(sms));
  assert.equal(user.phone, E164);
  assert.deepEqual(user.roles, ["USER"]);
  const me = await svc.getUserFromToken(token);
  assert.equal(me?.id, user.id);
});

test("ارقام فارسی در کد پذیرفته می‌شود", async () => {
  const { svc, sms } = setup();
  await svc.requestOtp(PHONE);
  const fa = code(sms).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] as string);
  await svc.verifyOtp(PHONE, fa);
});

test("شماره‌ی نامعتبر رد می‌شود", async () => {
  const { svc } = setup();
  await rejects(svc.requestOtp("12345"), "INVALID_PHONE");
  await rejects(svc.requestOtp("02112345678"), "INVALID_PHONE");
});

test("کد در دیتابیس به صورت هش ذخیره می‌شود نه متن ساده", async () => {
  const { svc, store, sms } = setup();
  await svc.requestOtp(PHONE);
  const rec = await store.getLatestActiveOtp(E164, new Date("2026-11-05T10:00:01Z"));
  assert.ok(rec);
  assert.notEqual(rec!.codeHash, code(sms));
  assert.equal(rec!.codeHash, hashOtp(SECRET, E164, code(sms)));
  assert.equal(rec!.codeHash.includes(code(sms)), false);
});

test("کد غلط: پیام عمومی؛ پس از ۵ تلاش حتی کد درست هم قفل است", async () => {
  const { svc, sms } = setup();
  await svc.requestOtp(PHONE);
  const good = code(sms);
  const bad = good === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) await rejects(svc.verifyOtp(PHONE, bad), "INVALID_CODE");
  await rejects(svc.verifyOtp(PHONE, good), "INVALID_CODE");
});

test("کد یک‌بارمصرف است", async () => {
  const { svc, sms } = setup();
  await svc.requestOtp(PHONE);
  const c = code(sms);
  await svc.verifyOtp(PHONE, c);
  await rejects(svc.verifyOtp(PHONE, c), "INVALID_CODE");
});

test("کد بعد از ۲ دقیقه منقضی می‌شود", async () => {
  const { svc, sms, advance } = setup();
  await svc.requestOtp(PHONE);
  advance(121);
  await rejects(svc.verifyOtp(PHONE, code(sms)), "INVALID_CODE");
});

test("کد برای شماره‌ی دیگر کار نمی‌کند", async () => {
  const { svc, sms } = setup();
  await svc.requestOtp(PHONE);
  await rejects(svc.verifyOtp("09350000000", code(sms)), "INVALID_CODE");
});

test("فاصله‌ی ۶۰ ثانیه بین درخواست‌ها (Cooldown) با زمان باقی‌مانده", async () => {
  const { svc, advance } = setup();
  await svc.requestOtp(PHONE);
  advance(10);
  await assert.rejects(svc.requestOtp(PHONE), (e: unknown) => e instanceof AuthError && e.code === "COOLDOWN" && e.retryAfterSec === 50);
  advance(51);
  await svc.requestOtp(PHONE);
});

test("حداکثر ۵ درخواست در ساعت", async () => {
  const { svc, advance } = setup();
  for (let i = 0; i < 5; i++) { await svc.requestOtp(PHONE); advance(61); }
  await rejects(svc.requestOtp(PHONE), "RATE_LIMITED");
  advance(3600);
  await svc.requestOtp(PHONE);
});

test("درخواست جدید، کد قدیمی را بی‌اثر می‌کند (آخرین کد معتبر است)", async () => {
  const { svc, sms, advance } = setup();
  await svc.requestOtp(PHONE);
  const first = code(sms);
  advance(61);
  await svc.requestOtp(PHONE);
  const second = code(sms);
  if (first !== second) await rejects(svc.verifyOtp(PHONE, first), "INVALID_CODE");
  await svc.verifyOtp(PHONE, second);
});

test("هر ورود توکن جدید می‌سازد و فقط هش توکن نگه‌داری می‌شود", async () => {
  const { svc, sms, store, advance } = setup();
  await svc.requestOtp(PHONE);
  const a = await svc.verifyOtp(PHONE, code(sms));
  advance(61);
  await svc.requestOtp(PHONE);
  const b = await svc.verifyOtp(PHONE, code(sms));
  assert.notEqual(a.token, b.token);
  assert.equal(a.user.id, b.user.id);
  assert.equal(await store.findSession(a.token), null); // متن توکن، کلید ذخیره نیست
  assert.ok(await store.findSession(hashSessionToken(a.token)));
});

test("Session بعد از ۳۰ روز منقضی می‌شود و خروج آن را حذف می‌کند", async () => {
  const { svc, sms, advance } = setup();
  await svc.requestOtp(PHONE);
  const { token } = await svc.verifyOtp(PHONE, code(sms));
  advance(29 * 24 * 3600);
  assert.ok(await svc.getUserFromToken(token));
  advance(2 * 24 * 3600);
  assert.equal(await svc.getUserFromToken(token), null);

  const s2 = setup();
  await s2.svc.requestOtp(PHONE);
  const l = await s2.svc.verifyOtp(PHONE, code(s2.sms));
  await s2.svc.logout(l.token);
  assert.equal(await s2.svc.getUserFromToken(l.token), null);
});

test("توکن نامعتبر/خالی/بسیار بلند → null", async () => {
  const { svc } = setup();
  assert.equal(await svc.getUserFromToken(undefined), null);
  assert.equal(await svc.getUserFromToken(""), null);
  assert.equal(await svc.getUserFromToken("x".repeat(500)), null);
  assert.equal(await svc.getUserFromToken("abc"), null);
});

test("کاربر تعلیق‌شده نه وارد می‌شود و نه نشست قبلی‌اش کار می‌کند", async () => {
  const { svc, sms, store, advance } = setup();
  await svc.requestOtp(PHONE);
  const { token, user } = await svc.verifyOtp(PHONE, code(sms));
  store.__setStatus(user.id, "SUSPENDED");
  assert.equal(await svc.getUserFromToken(token), null);
  advance(61);
  await svc.requestOtp(PHONE);
  await rejects(svc.verifyOtp(PHONE, code(sms)), "INVALID_CODE");
});

test("خروج از همه‌ی دستگاه‌ها", async () => {
  const { svc, sms, advance } = setup();
  await svc.requestOtp(PHONE);
  const a = await svc.verifyOtp(PHONE, code(sms));
  advance(61);
  await svc.requestOtp(PHONE);
  const b = await svc.verifyOtp(PHONE, code(sms));
  await svc.logoutEverywhere(a.user.id);
  assert.equal(await svc.getUserFromToken(a.token), null);
  assert.equal(await svc.getUserFromToken(b.token), null);
});

test("ارسال پیامک ناموفق خطای مشخص می‌دهد", async () => {
  const store = new InMemoryAuthStore();
  const svc = new AuthService({ store, secret: SECRET, sms: { send: async () => { throw new Error("down"); } } });
  await rejects(svc.requestOtp(PHONE), "SMS_FAILED");
});

test("به‌روزرسانی نام: اعتبارسنجی و پاک‌سازی فاصله‌ها", async () => {
  const { svc, sms } = setup();
  await svc.requestOtp(PHONE);
  const { user } = await svc.verifyOtp(PHONE, code(sms));
  assert.equal((await svc.updateName(user.id, "  علی   رضایی ")).name, "علی رضایی");
  await rejects(svc.updateName(user.id, "ا"), "INVALID_NAME");
  await rejects(svc.updateName(user.id, "<script>"), "INVALID_NAME");
  await rejects(svc.updateName(user.id, "ا".repeat(61)), "INVALID_NAME");
});

test("کد OTP همیشه ۶ رقمی و توکن‌ها یکتا و بلند هستند", () => {
  for (let i = 0; i < 200; i++) assert.match(generateOtpCode(), /^\d{6}$/);
  const tokens = new Set(Array.from({ length: 100 }, generateSessionToken));
  assert.equal(tokens.size, 100);
  assert.ok([...tokens].every((t) => t.length >= 43));
});

test("becomeOwner فقط نقش OWNER اضافه می‌کند و تکراری نمی‌سازد", async () => {
  const { svc, sms } = setup();
  await svc.requestOtp(PHONE);
  const { user, token } = await svc.verifyOtp(PHONE, code(sms));
  const a = await svc.becomeOwner(user.id);
  assert.deepEqual(a.roles, ["USER", "OWNER"]);
  assert.deepEqual((await svc.becomeOwner(user.id)).roles, ["USER", "OWNER"]);
  assert.deepEqual((await svc.getUserFromToken(token))?.roles, ["USER", "OWNER"]);
  await rejects(svc.becomeOwner("nope"), "UNAUTHENTICATED");
});

test("grantRole فقط AGENT می‌دهد (ناظر/مدیر هرگز از این مسیر داده نمی‌شوند)", async () => {
  const { svc, sms } = setup();
  await svc.requestOtp(PHONE);
  const { user } = await svc.verifyOtp(PHONE, code(sms));
  assert.deepEqual((await svc.grantRole(user.id, "AGENT")).roles, ["USER", "AGENT"]);
  await assert.rejects(svc.grantRole(user.id, "ADMIN" as never));
  await assert.rejects(svc.grantRole(user.id, "MODERATOR" as never));
  await rejects(svc.grantRole("nope", "AGENT"), "UNAUTHENTICATED");
});
