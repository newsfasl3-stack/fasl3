import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("daily-report desk migration creates desk and moves the analytical report", () => {
  const m = read("migrations/0117_daily_report_desk.sql");
  assert.match(m, /desk-daily-report','daily-report','گزارش روز'/);
  assert.match(m, /UPDATE articles SET desk_id='desk-daily-report'[\s\S]*draft-74457600-6dad-4ab2-9078-7e87a81f1bda/);
});

test("گزارش روز appears in site navigation, homepage boxes/slider and panel menus", () => {
  const home = read("src/home.js");
  assert.ok((home.match(/href="\/desk\/daily-report">گزارش روز/g) || []).length >= 3);
  assert.match(home, /'world','daily-report','other'/);
  const panel = read("src/panel.js");
  assert.match(panel, /id:"daily-report",ai:"daily-report",title:"گزارش روز"/);
  assert.match(panel, /code:"daily-report",title:"گزارش روز"/);
  const index = read("src/index.js");
  assert.match(index, /code IN \('rights','society','education-public','economy','multimedia','world','daily-report'\)/);
});
