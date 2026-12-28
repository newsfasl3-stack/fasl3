import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { selectedStage, selectedNextStep, listSelectedProcess } from "../src/selected-process.js";

test("stages map workflow states incl stopped with reason", () => {
  assert.equal(selectedStage({ workflow_status: "failed", current_step: "تدوین خبر", progress: 29 }).label, "متوقف با علت");
  assert.equal(selectedStage({ workflow_status: "image_blocked", current_step: "کنترل تصویر", progress: 43 }).key, "stopped");
  assert.equal(selectedStage({ workflow_status: "waiting_user", current_step: "بازبینی نهایی" }).label, "منتظر تأیید");
  assert.equal(selectedStage({ article_status: "published" }).label, "منتشرشده");
  assert.match(selectedNextStep({}, { key: "stopped" }), /تولید مجدد/);
});

test("list shows selected subjects with blocker, queue and scope", async () => {
  const rows = [
    { idea_id: "1", title: "الف", idea_status: "approved", desk_id: "desk-rights", desk_title: "حقوق شهروندی", workflow_status: "failed", current_step: "تدوین خبر", progress: 29, workflow_created_at: "2026-12-28T20:06:32Z", workflow_updated_at: "2026-12-28T20:12:18Z", selected_at: "2026-12-28T20:06:32Z", stop_reason: "نگاه حقوقی ساخته نشد", selector_name: "شهرام" },
    { idea_id: "2", title: "ب", idea_status: "approved", desk_id: "desk-rights", desk_title: "حقوق شهروندی", article_id: "a2", article_status: "draft", body_len: 2231, workflow_status: "image_blocked", current_step: "کنترل تصویر", progress: 43, workflow_created_at: "2026-12-28T20:07:33Z", workflow_updated_at: "2026-12-28T20:14:35Z", image_error: "نیازمند عکس" },
  ];
  let seenSql = "", seenBinds = [];
  const env = { DB: { prepare(sql) { seenSql = sql; return { bind(...b) { seenBinds = b; return { all: async () => ({ results: rows }) }; } }; } } };
  const items = await listSelectedProcess(env, {}, { kind: "desks", ids: ["desk-rights"] });
  assert.equal(items.length, 2);
  assert.equal(items[0].blocker, "نگاه حقوقی ساخته نشد");
  assert.equal(items[1].queue_position, 2);
  assert.match(seenSql, /si\.status IN \('approved','assigned'\)/);
  assert.deepEqual(seenBinds, ["desk-rights"]);
});

test("dashboard has selected-process section and zero is not a dot", () => {
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.match(panel, /پروسه سوژه‌های انتخاب‌شده/);
  assert.match(panel, /\/api\/dashboard\/selected-process/);
  assert.match(panel, /if\(Number\(n\)===0\)return "۰"/);
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /\/api\/dashboard\/selected-process/);
});
