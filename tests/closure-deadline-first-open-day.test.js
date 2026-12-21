import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql = readFileSync(new URL("../migrations/0169_closure_deadline_first_open_day.sql", import.meta.url), "utf8");

test("مهلت خبر تعطیلی دادگاه به اولین روز باز بعد گره می‌خورد، نه چهارشنبه", () => {
  assert.match(sql, /تعطیلی سه‌شنبه دادگاه، آخرین مهلت اعتراض را به اولین روز باز بعد می‌اندازد/);
  assert.match(sql, /نخستین روز باز بعد از تعطیلی آخرین روز اقدام شماست/);
  assert.match(sql, /WHERE slug='judiciary-closure-1-dey-deadlines'/);
  assert.doesNotMatch(sql, /published_at\s*=/);
});
