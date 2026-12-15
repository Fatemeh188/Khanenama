import { test } from "node:test";
import assert from "node:assert/strict";
import { makeSmsNotifier } from "./sms-notifier.ts";

const n = { userId: "u1", type: "message.new", title: "پیام جدید", body: "متن خصوصی", href: "/dashboard/messages/1" };

test("sends title only for allowed types when enabled", async () => {
  const sent: string[] = [];
  const f = makeSmsNotifier({ enabled: () => true, getPhone: async () => "09120000000", send: async (_p, m) => { sent.push(m); }, siteUrl: "https://x.ir/" });
  await f(n);
  assert.deepEqual(sent, ["خانه‌نما: پیام جدید https://x.ir/dashboard/messages/1"]);
  assert.ok(!sent[0]!.includes("متن خصوصی"));
  await f({ ...n, type: "search.alert" });
  assert.equal(sent.length, 1);
});

test("disabled, missing phone and send failure are all silent", async () => {
  let calls = 0;
  await makeSmsNotifier({ enabled: () => false, getPhone: async () => "0912", send: async () => { calls++; } })(n);
  await makeSmsNotifier({ enabled: () => true, getPhone: async () => null, send: async () => { calls++; } })(n);
  await makeSmsNotifier({ enabled: () => true, getPhone: async () => "0912", send: async () => { throw new Error("x"); } })(n);
  assert.equal(calls, 0);
});
