import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");

test("پایان هر مطلب پیوند روشن بازگشت به صفحه اصلی دارد", () => {
  assert.match(home, /class="article-home-return"/);
  assert.match(home, /article-home-return[\s\S]*?href="\/" data-home-link/);
  assert.match(home, /بازگشت به صفحه اصلی<\/span>/);
  // داخل خود مقاله و پس از منابع می‌نشیند، نه فقط زیر مطالب مرتبط
  assert.ok(home.indexOf("${sourcesHtml}<nav class=\"article-home-return\"") > -1);
  assert.match(home, /\.article-home-return a\{[^}]*background:#013765/);
});

test("آیکون شناور بازگشت به بالای صفحه با اسکرول ظاهر می‌شود و روی ناوبری پایین نمی‌افتد", () => {
  assert.match(home, /class="back-to-top" data-back-to-top aria-label="بازگشت به بالای صفحه"/);
  assert.match(home, /\.back-to-top\{[^}]*position:fixed[^}]*bottom:calc\(84px \+ env\(safe-area-inset-bottom/);
  assert.match(home, /\.back-to-top\{[^}]*opacity:0;visibility:hidden/);
  assert.match(home, /bt\.classList\.toggle\("is-visible",window\.scrollY>600\)/);
  assert.match(home, /window\.scrollTo\(\{top:0,left:0,behavior:reduced\?"auto":"smooth"\}\)/);
  // دکمه پیش از ناوبری پایین در پوسته عمومی صفحه است تا در همه صفحه‌ها باشد
  assert.ok(home.indexOf("data-back-to-top") < home.indexOf('<nav class="bottom-nav"'));
});

test("بالای مطلب پیوند بازگشت به صفحه اصلی یا بخش نیست", () => {
  assert.doesNotMatch(home, /بازگشت به بخش /);
  assert.doesNotMatch(home, /backNav/);
  assert.match(home, /data-desk-title=/);
});
