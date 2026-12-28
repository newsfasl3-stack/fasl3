import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// سرریز موبایل بانک منابع (گزارش شهرام، ۲۳ آذر ۱۴۰۵): نشانی بلند و
// درصدگذاری‌شده منبع بدون شکستن خط، عرض صفحه را از نمایشگر بزرگ‌تر
// می‌کرد و کل پنل کوچک و به‌هم‌ریخته دیده می‌شد.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("panel page cannot overflow horizontally on mobile", () => {
  assert.ok(panel.includes("html,body{max-width:100%;overflow-x:hidden}"));
  assert.ok(panel.includes("#app,main,.workspace,.sidebar,.card,.row,.bar,.meta,.grid,.f{min-width:0;max-width:100%}"));
  assert.ok(panel.includes(".row>*,.bar>*,.meta>*{min-width:0;max-width:100%;overflow-wrap:anywhere}"));
});

test("long URLs wrap and render left-to-right", () => {
  assert.ok(panel.includes(".url-text{direction:ltr;text-align:left;unicode-bidi:plaintext;overflow-wrap:anywhere;word-break:break-word;min-width:0;max-width:100%}"));
  // بانک منابع: نشانی خام دیگر مستقیم در meta نمی‌نشیند
  assert.ok(panel.includes('x.url?h("a",{class:"url-text",dir:"ltr",href:x.url,target:"_blank",rel:"noopener"},[x.url]):"بدون نشانی"'));
  assert.ok(!panel.includes('[x.source_type,x.url||"بدون نشانی"]'));
  // دستور شهرام (۷ دی ۱۴۰۵): مدیریت منابع از صفحه رادار برداشته شد؛
  // نشانی منبع رادار دیگر در صفحه رادار رندر نمی‌شود و جای آن بانک منابع است.
  assert.ok(!panel.includes("s.feed_url"));
  assert.ok(panel.includes('h("span",{class:"url-text",dir:"ltr"},[inv.email])'));
});

test("form controls and grids stay inside the card", () => {
  assert.ok(panel.includes("input,select,textarea{max-width:100%;min-width:0}"));
  assert.ok(panel.includes(".grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px;min-width:0}"));
  assert.ok(panel.includes("pre{max-width:100%;overflow-wrap:anywhere}"));
});

test("source bank categories are uniform grid boxes, not irregular chips", () => {
  // گزارش شهرام (۲۳ آذر ۱۴۰۵): چیپ‌های دسته نامنظم و به‌هم‌ریخته بودند.
  assert.ok(panel.includes(".src-cat-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;min-width:0}"));
  assert.ok(panel.includes("@media(max-width:640px){.src-cat-grid{grid-template-columns:repeat(2,minmax(0,1fr))"));
  assert.ok(panel.includes('h("div",{class:"src-cat-grid"})'));
  assert.ok(panel.includes('class:"btn src-cat-box "+(on?"":"ghost")'));
  assert.ok(panel.includes('h("span",{class:"src-cat-count"},[fa(count)])'));
  assert.ok(!panel.includes('var chips=h("div",{style:"display:flex;flex-wrap:wrap;gap:7px"})'));
});
