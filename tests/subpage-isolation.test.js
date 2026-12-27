import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("each finance subsection opens as its own page without sibling finance cards", () => {
  const ui = read("../src/finance-panel.js");
  assert.match(ui, /function applyFinanceSubpage\(\)/);
  assert.match(ui, /\.single-subpage \.acc:not\(\.open\)\{display:none!important\}/);
  assert.match(ui, /بازگشت به زیربخش‌های مالی/);
  assert.match(ui, /openCard=openCard===ah\.dataset\.acc\?null:ah\.dataset\.acc;if\(openCard==="هزینه‌های ایاب‌وذهاب و مأموریت من"\)syncHash\("my-expense"\);else if\(openCard==="مطالب منتشرشده من"\)syncHash\("my-articles"\);render\(\)/);
  assert.match(ui, /applyFinanceSubpage\(\);/);
  assert.match(ui, /tabs\.hidden=!!active/);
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

test("finance header hash links navigate in place without returning to dashboard", () => {
  const ui = read("../src/finance-panel.js");
  const header = read("../src/panel-header.js");
  // Header links only change the hash on the finance page itself.
  assert.match(header, /\["مدیریت مالی","\/panel\/finance#summary"\]/);
  assert.match(header, /\["مالی من","\/panel\/finance#my-articles"\]/);
  assert.match(header, /\["ثبت هزینه ایاب‌وذهاب و مأموریت","\/panel\/finance#my-expense"\]/);
  // The finance page must react to that hash change, not only to first load.
  assert.match(ui, /window\.addEventListener\("hashchange",function\(\)\{if\(me&&!\(me\.bootstrap_required&&me\.is_admin\)\)routeFromHash\(\)\}\)/);
  assert.match(ui, /function routeFromHash\(\)\{/);
  assert.match(ui, /openCard=h==="my-expense"\?"هزینه‌های ایاب‌وذهاب و مأموریت من":"مطالب منتشرشده من";return loadTab\("my"\)/);
  assert.match(ui, /if\(tabAllowed\(h\)\)\{openCard=firstCardFor\(h\);return loadTab\(h\)\}/);
  // A role without permission gets a clear Persian message, never a sibling section.
  assert.match(ui, /نقش فعال شما مجوز ثبت هزینه ایاب‌وذهاب و مأموریت ندارد/);
  assert.match(ui, /نقش فعال شما برای این زیربخش مالی مجوز ندارد/);
  // Internal tabs and the back button keep the hash (and header highlight) in sync.
  assert.match(ui, /syncHash\(b\.dataset\.tab==="my"\?"my-articles":b\.dataset\.tab\)/);
  assert.match(ui, /finance-subpage-back/);
  // Role switching on the finance page reloads through the same hash route.
  assert.match(ui, /setActiveRole\(e\.target\.value\);broadcastSession\("role"\);me=null;cache=\{\};active=null;openCard=null;load\(\)/);
});
