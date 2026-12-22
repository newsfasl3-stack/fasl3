import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// لوگوی سایت در سربرگ پنل (دستور شهرام، ۲۳ آذر ۱۴۰۵: «لوگو سایت را
// جایگزین کنید»): نشان «ف» با ترازوی سایت جایگزین شد.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const header = readFileSync(new URL("../src/panel-header.js", import.meta.url), "utf8");

test("panel brand mark is the site logo, not the letter ف", () => {
  assert.ok(panel.includes('src:"/advocate-scales.png",alt:"فصل سوم"'));
  assert.ok(!panel.includes('h("div",{class:"brand-mark"},["ف"])'));
  assert.equal(panel.split("brandMark()").length - 1, 4); // تعریف + ورود + دعوت + انتخاب نقش؛ سربرگ هدر اصلی سایت را دارد
  assert.ok(header.includes('<img src="/advocate-scales.png" alt="ترازوی عدالت و کتاب — فصل سوم"'));
  assert.ok(panel.includes("panelHeader(\"بخش تحریریه\""));
});

test("white scales sit on the deep navy site tile, contained", () => {
  assert.ok(panel.includes(".brand-mark{background:#013765;"));
  assert.ok(panel.includes(".brand-mark img{width:100%;height:100%;object-fit:contain;display:block}"));
});
