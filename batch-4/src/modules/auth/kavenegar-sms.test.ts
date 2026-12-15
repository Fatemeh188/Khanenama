import { test } from "node:test";
import assert from "node:assert/strict";
import { KavenegarSmsProvider } from "./kavenegar-sms.ts";

const okFetch = (calls: Array<{ url: string; body: string }>) =>
  (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), body: String(init?.body) });
    return new Response(JSON.stringify({ return: { status: 200 } }), { status: 200 });
  }) as typeof fetch;

test("ارسال: شماره‌ی محلی، فرم‌کدشده، sender اختیاری", async () => {
  const calls: Array<{ url: string; body: string }> = [];
  await new KavenegarSmsProvider("KEY123", "1000xyz", okFetch(calls)).send("+989123456789", "کد ورود: 123456");
  assert.match(calls[0]!.url, /^https:\/\/api\.kavenegar\.com\/v1\/KEY123\/sms\/send\.json$/);
  const p = new URLSearchParams(calls[0]!.body);
  assert.equal(p.get("receptor"), "09123456789");
  assert.equal(p.get("message"), "کد ورود: 123456");
  assert.equal(p.get("sender"), "1000xyz");
});

test("وضعیت غیر ۲۰۰ یا HTTP خطا ⇒ خطا، بدون نشت کلید یا کد", async () => {
  const bad = (async () => new Response(JSON.stringify({ return: { status: 411 } }), { status: 200 })) as unknown as typeof fetch;
  await assert.rejects(new KavenegarSmsProvider("SECRETKEY", undefined, bad).send("+989123456789", "کد 654321"), (e: Error) => e.message === "sms_failed:411" && !e.message.includes("SECRETKEY"));
  const http = (async () => new Response("oops", { status: 502 })) as unknown as typeof fetch;
  await assert.rejects(new KavenegarSmsProvider("K", undefined, http).send("+989123456789", "m"), /sms_failed:502/);
});

test("خطای شبکه و timeout پیام عمومی می‌دهند", async () => {
  const net = (async () => { throw new Error("connect ECONNREFUSED key=SECRETKEY"); }) as unknown as typeof fetch;
  await assert.rejects(new KavenegarSmsProvider("SECRETKEY", undefined, net).send("+989123456789", "m"), (e: Error) => e.message === "sms_network_error");
  const hang = ((_u: unknown, init?: RequestInit) => new Promise((_r, rej) => init?.signal?.addEventListener("abort", () => rej(new Error("aborted"))))) as unknown as typeof fetch;
  await assert.rejects(new KavenegarSmsProvider("K", undefined, hang, 20).send("+989123456789", "m"), (e: Error) => e.message === "sms_timeout");
});

test("بدون کلید ساخته نمی‌شود", () => assert.throws(() => new KavenegarSmsProvider("")));
