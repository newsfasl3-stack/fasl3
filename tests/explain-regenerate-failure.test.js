import test from "node:test";
import assert from "node:assert/strict";
import { explainMissingRegenerateCandidate } from "../src/drafts.js";

const envWith = (article, radar = null, queue = null) => ({ DB: { prepare(sql) { return { bind() { return {
  first: async () => sql.includes("FROM articles a") ? article : sql.includes("FROM radar_items") ? radar : queue
}; } }; } } });
const ok = { id: "a1", status: "published", desk_id: "d1", story_idea_id: null, body: "متن", desk_active: 1, desk_title: "گزارش روز" };

test("پرونده بدون بخش: علت و راه‌حل روشن گفته می‌شود", async () => {
  const msg = await explainMissingRegenerateCandidate(envWith({ ...ok, desk_id: null }), "a1", true);
  assert.match(msg, /بخش \(دپارتمان\) تعیین نشده/);
});
test("بخش غیرفعال", async () => {
  assert.match(await explainMissingRegenerateCandidate(envWith({ ...ok, desk_active: 0 }), "a1", true), /فعال نیست/);
});
test("پرونده بدون متن", async () => {
  assert.match(await explainMissingRegenerateCandidate(envWith({ ...ok, body: "" }), "a1", true), /متن و سوژه متصل ندارد/);
});
test("خبر منتشرشده بدون حالت تبدیل مجاز نیست", async () => {
  assert.match(await explainMissingRegenerateCandidate(envWith(ok), "a1", false), /اجازه تنظیم دوباره نمی‌دهد/);
});
test("سوژه رادار غیر آماده و صف مسدود", async () => {
  assert.match(await explainMissingRegenerateCandidate(envWith({ ...ok, story_idea_id: "s1" }, { status: "published" }), "a1", true), /در وضعیت «published»/);
  assert.match(await explainMissingRegenerateCandidate(envWith(ok, null, { classification: "blocked" }), "a1", true), /مسدود/);
});
test("پرونده سالم علتی برنمی‌گرداند و پرونده ناموجود پیام می‌دهد", async () => {
  assert.equal(await explainMissingRegenerateCandidate(envWith(ok), "a1", true), null);
  assert.match(await explainMissingRegenerateCandidate(envWith(null), "a1", true), /پیدا نشد/);
});
