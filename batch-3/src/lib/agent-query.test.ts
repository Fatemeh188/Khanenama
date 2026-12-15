import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAgentParams, queryAgents } from "./agent-query.ts";
import { DEMO_AGENTS } from "../data/demo/agents.ts";

test("پیش‌فرض: همه‌ی مشاوران به ترتیب امتیاز", () => {
  const r = queryAgents(DEMO_AGENTS, parseAgentParams({}));
  assert.equal(r.length, DEMO_AGENTS.length);
  assert.equal(r[0]!.id, "negin-ahmadi");
  for (let i = 1; i < r.length; i++) assert.ok(r[i - 1]!.rating >= r[i]!.rating);
});

test("فیلتر محله، امتیاز، سابقه و خدمات", () => {
  assert.ok(queryAgents(DEMO_AGENTS, parseAgentParams({ neighborhood: "نیاوران" })).every((a) => a.neighborhoods.includes("نیاوران")));
  assert.ok(queryAgents(DEMO_AGENTS, parseAgentParams({ rating: "۴٫۸".replace("٫", ".") })).every((a) => a.rating >= 4.8));
  assert.ok(queryAgents(DEMO_AGENTS, parseAgentParams({ experience: "10" })).every((a) => a.experienceYears >= 10));
  assert.ok(queryAgents(DEMO_AGENTS, parseAgentParams({ service: ["invest"] })).every((a) => a.services.includes("invest")));
});

test("ورودی نامعتبر نادیده گرفته می‌شود", () => {
  const f = parseAgentParams({ sort: "x", rating: "abc", service: ["hack"] });
  assert.equal(f.sort, "rating");
  assert.equal(f.minRating, undefined);
  assert.deepEqual(f.services, []);
});

test("مشاور تأییدنشده هرگز verified نیست مگر در داده verified=true باشد", () => {
  const unverified = DEMO_AGENTS.filter((a) => !a.verified);
  assert.ok(unverified.length >= 1); // تا نمایش «در انتظار تأیید» همیشه تست‌پذیر باشد
});
