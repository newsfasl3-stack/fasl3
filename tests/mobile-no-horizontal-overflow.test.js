import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// گزارش شهرام (۲۵ آذر ۱۴۰۵): کارت‌های پیشخوان از کادر گوشی بیرون زده
// بودند و صفحه لرزان بود؛ همه صفحات باید در قاب موبایل بمانند.
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");

test("panel: page is clipped to the phone frame at 360/390/430px", () => {
  assert.ok(panel.includes("html,body{width:100%;max-width:100%;overflow-x:clip}"));
  assert.ok(panel.includes("#app{width:100%}"));
  assert.ok(panel.includes("img,video,iframe,canvas,svg{max-width:100%}"));
  assert.ok(panel.includes("table{display:block;max-width:100%;overflow-x:auto}"));
});

test("panel: grid and flex children can shrink instead of overflowing", () => {
  assert.ok(panel.includes(".dashboard-metrics"));
  assert.ok(panel.includes(")>*{min-width:0;max-width:100%}"));
  assert.ok(panel.includes(".tag{white-space:normal;overflow-wrap:anywhere}"));
  assert.ok(panel.includes(".dashboard-bar-row{grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) 34px;gap:6px}"));
  assert.ok(panel.includes(".dashboard-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}"));
});

test("panel: inputs use 16px on mobile so iOS does not zoom and shake the page", () => {
  assert.ok(panel.includes("@media(max-width:640px){\n input,select,textarea{font-size:16px}"));
  assert.ok(panel.includes("header h1,.brand-text .mut{white-space:normal;overflow-wrap:anywhere}"));
});

test("public site: homepage and article stay inside the phone frame", () => {
  assert.ok(home.includes("html,body{width:100%;max-width:100%;overflow-x:clip}"));
  assert.ok(home.includes(".brand{min-width:0}"));
  assert.ok(home.includes(".wrap{width:calc(100% - 24px)}"));
  assert.ok(home.includes("input,select,textarea{font-size:16px}"));
});
