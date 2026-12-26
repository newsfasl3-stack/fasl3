import test from "node:test";
import assert from "node:assert/strict";
import { assessDraftQuality } from "../src/drafts.js";
test("kicker never replaces the headline", () => {
  const body = Array.from({length: 90}, () => "مردم حق دارند مبلغ حمایت و مسیر اعتراض را روشن بدانند و نهاد مسئول پاسخ‌گو باشد.").join("\n\n");
  const q = assessDraftQuality({title:"گزارش تحلیلی فصل سوم",kicker:"گزارش تحلیلی فصل سوم",lead:"لید",body},{production_format:"analytical_report",title:"کالابرگ"});
  assert.ok(q.issues.includes("title_is_kicker"));
});
