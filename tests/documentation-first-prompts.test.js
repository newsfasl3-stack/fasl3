import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ANALYTICAL_REPORT_PROMPT } from "../src/analytical-report-prompt.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");

test("دستور تولید خبر تحلیل حقوقی را به مستندات ورودی گره می‌زند و جعل را ممنوع می‌کند", () => {
  assert.match(drafts, /اولویت مستندات در تحلیل حقوقی/);
  assert.match(drafts, /هرگز ماده، شماره، رأی یا نقل‌قول را از حافظه نسازید/);
});

test("دستور گزارش تحلیلی حکم صریح سند، تفسیر و ادعا را جدا می‌کند", () => {
  assert.match(ANALYTICAL_REPORT_PROMPT, /اولویت مستندات/);
  assert.match(ANALYTICAL_REPORT_PROMPT, /آنچه سند صریحاً می‌گوید، تفسیر حقوقی تحریریه/);
  assert.match(ANALYTICAL_REPORT_PROMPT, /ماده، شماره، رأی یا نقل‌قول را از حافظه نساز/);
});
