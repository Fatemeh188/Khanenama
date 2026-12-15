import { test } from "node:test";
import assert from "node:assert/strict";
import { MemoryRateLimiter, UpstashRateLimiter, enforceRateLimit, rateKey } from "./rate-limit.ts";
import { HttpError } from "./http.ts";

test("MemoryRateLimiter: پنجره‌ی ثابت و بازنشانی", async () => {
  let t = 0;
  const l = new MemoryRateLimiter(() => t);
  assert.equal((await l.hit("k", 2, 60)).allowed, true);
  assert.equal((await l.hit("k", 2, 60)).allowed, true);
  const r = await l.hit("k", 2, 60);
  assert.equal(r.allowed, false);
  assert.ok(r.retryAfterSec >= 1 && r.retryAfterSec <= 60);
  assert.equal((await l.hit("other", 2, 60)).allowed, true);
  t = 61_000;
  assert.equal((await l.hit("k", 2, 60)).allowed, true);
});

test("Upstash: درخواست pipeline درست و تصمیم بر اساس شمارنده", async () => {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  let count = 0;
  const fetchFn = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    count += 1;
    return new Response(JSON.stringify([{ result: count }, { result: 1 }, { result: 42 }]), { status: 200 });
  };
  const l = new UpstashRateLimiter("https://x.upstash.io/", "tok", undefined, fetchFn);
  assert.equal((await l.hit("rl:a", 2, 60)).allowed, true);
  assert.equal((await l.hit("rl:a", 2, 60)).allowed, true);
  const third = await l.hit("rl:a", 2, 60);
  assert.deepEqual(third, { allowed: false, retryAfterSec: 42 });
  assert.equal(calls[0]!.url, "https://x.upstash.io/pipeline");
  assert.equal((calls[0]!.init.headers as Record<string, string>).Authorization, "Bearer tok");
  assert.deepEqual(JSON.parse(calls[0]!.init.body as string), [["INCR", "rl:a"], ["EXPIRE", "rl:a", "60", "NX"], ["TTL", "rl:a"]]);
});

test("Upstash خراب/کند/پاسخ نامعتبر → پشتیبان درون‌حافظه (محدودیت همچنان برقرار)", async () => {
  const warn = console.warn; console.warn = () => undefined;
  try {
    for (const fetchFn of [
      async () => { throw new Error("network"); },
      async () => new Response("nope", { status: 500 }),
      async () => new Response(JSON.stringify([{ error: "ERR" }]), { status: 200 }),
    ]) {
      const l = new UpstashRateLimiter("https://x", "t", new MemoryRateLimiter(), fetchFn as never);
      assert.equal((await l.hit("k", 1, 60)).allowed, true);
      assert.equal((await l.hit("k", 1, 60)).allowed, false);
    }
  } finally { console.warn = warn; }
});

test("enforceRateLimit: ۴۲۹ پس از حد؛ کلید IP خام را نشت نمی‌دهد", async () => {
  const l = new MemoryRateLimiter();
  await enforceRateLimit("1.2.3.4", "t", 1, 60, "x", l);
  await assert.rejects(enforceRateLimit("1.2.3.4", "t", 1, 60, "x", l), (e: unknown) => e instanceof HttpError && e.status === 429);
  await enforceRateLimit("5.6.7.8", "t", 1, 60, "x", l);
  assert.equal(rateKey("t", "1.2.3.4").includes("1.2.3.4"), false);
  assert.notEqual(rateKey("t", "1.2.3.4"), rateKey("t", "5.6.7.8"));
});
