import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");

test("پیوند خانه و بازگشت به صفحه اصلی نشانه خانه دارند", () => {
  assert.match(home, /<a class="brand" href="\/" data-home-link/);
  assert.match(home, /<a href="\/" aria-label="خانه" data-home-link>/);
  assert.ok((home.match(/<a class="back" href="\/" data-home-link>/g) || []).length >= 5);
});

test("خانه بازیابی اسکرول را خاموش و با نشانی تازه به بالای صفحه می‌رود", () => {
  assert.match(home, /history\.scrollRestoration="manual"/);
  assert.match(home, /location\.assign\("\/\?home="\+Date\.now\(\)\+"#top"\)/);
  assert.match(home, /window\.scrollTo\(\{top:0,left:0,behavior:"instant"\}\)/);
  assert.match(home, /addEventListener\("pageshow",topNow\)/);
  assert.match(home, /history\.replaceState\(null,"","\/"\)/);
});
