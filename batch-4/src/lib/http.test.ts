import { test } from "node:test";
import assert from "node:assert/strict";
import { assertSameOrigin, readJson, FixedWindowLimiter, HttpError, clientIp, str } from "./http.ts";

const req = (headers: Record<string, string>, body?: string) =>
  new Request("https://khanenama.test/api/x", { method: "POST", headers, body });

test("assertSameOrigin: هم‌مبدأ مجاز، بقیه رد", () => {
  assert.doesNotThrow(() => assertSameOrigin(req({ host: "khanenama.test", origin: "https://khanenama.test" })));
  assert.doesNotThrow(() => assertSameOrigin(req({ host: "khanenama.test", referer: "https://khanenama.test/login" })));
  const bad: Array<Record<string, string>> = [
    { host: "khanenama.test", origin: "https://evil.com" },
    { host: "khanenama.test", origin: "null" },
    { host: "khanenama.test" },
    { origin: "https://khanenama.test" },
  ];
  for (const h of bad) assert.throws(() => assertSameOrigin(req(h)), (e: unknown) => e instanceof HttpError && e.status === 403);
});

test("readJson: سقف اندازه، قالب نامعتبر و غیرشیء", async () => {
  assert.deepEqual(await readJson(req({}, '{"a":1}')), { a: 1 });
  await assert.rejects(readJson(req({}, "x".repeat(3000))), (e: unknown) => e instanceof HttpError && e.status === 413);
  await assert.rejects(readJson(req({}, "{bad")), (e: unknown) => e instanceof HttpError && e.status === 400);
  await assert.rejects(readJson(req({}, "[1]")), (e: unknown) => e instanceof HttpError && e.status === 400);
  await assert.rejects(readJson(req({}, "null")), (e: unknown) => e instanceof HttpError && e.status === 400);
});

test("str فقط رشته می‌پذیرد و کوتاه می‌کند", () => {
  assert.equal(str(123), "");
  assert.equal(str({}), "");
  assert.equal(str("abcdef", 3), "abc");
});

test("FixedWindowLimiter", () => {
  let t = 0;
  const l = new FixedWindowLimiter(3, 1000, () => t);
  assert.deepEqual([1, 2, 3, 4].map(() => l.check("ip")), [true, true, true, false]);
  assert.equal(l.check("other"), true);
  t = 1001;
  assert.equal(l.check("ip"), true);
});

test("clientIp از x-forwarded-for", () => {
  assert.equal(clientIp(req({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" })), "1.2.3.4");
  assert.equal(clientIp(req({})), "unknown");
});
