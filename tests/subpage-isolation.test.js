import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("each finance subsection opens as its own page without sibling finance cards", () => {
  const ui = read("../src/finance-panel.js");
  assert.match(ui, /function applyFinanceSubpage\(\)/);
  assert.match(ui, /\.single-subpage \.acc:not\(\.open\)\{display:none!important\}/);
  assert.match(ui, /بازگشت به زیربخش‌های مالی/);
  assert.match(ui, /openCard=openCard===ah\.dataset\.acc\?null:ah\.dataset\.acc;render\(\)/);
  assert.match(ui, /applyFinanceSubpage\(\);/);
  assert.match(ui, /tabs\.hidden=!!\(open&&openCard\)/);
  assert.match(ui, /\[hidden\]\{display:none!important\}/);
});

test("each members-dashboard subsection opens alone with a way back", () => {
  const ui = read("../src/member-panel.js");
  assert.match(ui, /function applyMemberSubpage\(\)/);
  assert.match(ui, /بازگشت به سربرگ‌های پیشخوان/);
  assert.match(ui, /if\(child!==panel\)child\.hidden=true/);
  assert.match(ui, /openPanel=null;openCard=openCard===ah\.dataset\.acc\?null:ah\.dataset\.acc;render\(\)/);
  assert.match(ui, /\[hidden\]\{display:none!important\}/);
});

test("editorial panel renders one selected subsection view at a time", () => {
  const ui = read("../src/panel.js");
  assert.match(ui, /function setTab\(tab,replace\)/);
  assert.match(ui, /S\.tab=tab;var url="\/panel\/"\+encodeURIComponent\(tab\)/);
  assert.match(ui, /else if\(S\.tab==="dashboard"\)dashboardView\(main\)/);
  assert.match(ui, /else if\(S\.tab==="account"\)accountView\(main\)/);
});
