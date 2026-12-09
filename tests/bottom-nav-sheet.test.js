import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");

test("برگه منوی ناوبری پایین تمام‌عرض است و وسط‌چین نیست", () => {
  const panel = home.match(/\.bottom-nav-panel\{[^}]*\}/);
  assert.ok(panel, "قانون .bottom-nav-panel باید وجود داشته باشد");
  assert.match(panel[0], /left:12px/);
  assert.match(panel[0], /right:12px/);
  assert.match(panel[0], /bottom:calc\(100% \+ 12px\)/);
  assert.doesNotMatch(panel[0], /translateX\(-50%\)/);
  assert.doesNotMatch(panel[0], /min-width:190px/);
});

test("نگهدارنده منو static است تا برگه نسبت به ناوبری کامل قرار گیرد", () => {
  assert.match(home, /\.bottom-nav-drop\{position:static/);
});

test("هر سه برگه عنوان دارند", () => {
  assert.match(home, /<p class="bottom-nav-panel-title">دپارتمان‌ها<\/p>/);
  assert.match(home, /<p class="bottom-nav-panel-title">شبکه‌های اجتماعی<\/p>/);
  assert.match(home, /<p class="bottom-nav-panel-title">بیشتر<\/p>/);
});

test("برگه دستگیره و گوشه گرد و حداکثر ارتفاع دارد", () => {
  assert.match(home, /\.bottom-nav-panel::before/);
  assert.match(home, /\.bottom-nav-panel\{[^}]*border-radius:18px/);
  assert.match(home, /\.bottom-nav-panel\{[^}]*max-height:min\(60vh,420px\)/);
});

test("باز شدن یک منو، منوهای دیگر را می‌بندد", () => {
  assert.match(home, /querySelectorAll\("\.bottom-nav-drop"\)/);
  assert.match(home, /addEventListener\("toggle"/);
  assert.match(home, /o\.open=false/);
});

test("هر سه منو هنوز همه پیوندهایشان را دارند", () => {
  for (const href of ["/desk/rights", "/desk/society", "/desk/education-public", "/desk/economy", "/desk/multimedia", "/desk/world"]) {
    assert.ok(home.includes(`href="${href}"`), `پیوند ${href} باید در ناوبری پایین باشد`);
  }
  assert.ok(home.includes('href="https://t.me/fasle3"'));
  assert.ok(home.includes('href="/about"'));
  assert.ok(home.includes('href="/chapter-three"'));
});
