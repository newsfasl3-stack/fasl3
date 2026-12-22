import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// لوگوی سایت در سربرگ پنل (دستور شهرام، ۲۳ آذر ۱۴۰۵: «لوگو سایت را
// جایگزین کنید»): نشان «ف» با ترازوی سایت جایگزین شد.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("panel brand mark is the site logo, not the letter ف", () => {
  assert.ok(panel.includes('src:"/advocate-scales.png",alt:"فصل سوم"'));
  assert.ok(!panel.includes('h("div",{class:"brand-mark"},["ف"])'));
  assert.equal(panel.split("brandMark()").length - 1, 5); // تعریف + سربرگ + ورود + دعوت + انتخاب نقش
});

test("white scales sit on the deep navy site tile, contained", () => {
  assert.ok(panel.includes(".brand-mark{background:#013765;"));
  assert.ok(panel.includes(".brand-mark img{width:100%;height:100%;object-fit:contain;display:block}"));
});
