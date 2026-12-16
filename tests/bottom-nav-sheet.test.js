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

test("برگه‌های رویدادها و بیشتر عنوان دارند و گزارش روز پیوند مستقیم است", () => {
  assert.match(home, /<p class="bottom-nav-panel-title">رویدادها<\/p>/);
  assert.match(home, /<a href="\/desk\/daily-report" aria-label="گزارش روز">/);
  assert.match(home, /<small>گزارش روز<\/small>/);
  assert.doesNotMatch(home, /<small>شبکه‌های اجتماعی<\/small>/);
  assert.match(home, /<p class="bottom-nav-panel-title">شبکه‌های اجتماعی<\/p><a href="https:\/\/t\.me\/\+d8bjXpM3ams1YTFk"/);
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

test("منوها و فوتر پیوندهایشان را دارند", () => {
  for (const href of ["/desk/rights", "/desk/society", "/desk/education-public", "/desk/economy", "/desk/multimedia", "/desk/world"]) {
    assert.ok(home.includes(`href="${href}"`), `پیوند ${href} باید در ناوبری پایین باشد`);
  }
  assert.match(home, /bottom-nav-panel-title">رویدادها<\/p>.*<a href="\/articles">مقالات<\/a>/);
  assert.doesNotMatch(home, /bottom-nav-panel-title">رویدادها<\/p>(?:(?!<\/div>).)*href="\/desk\/daily-report"/);
  assert.doesNotMatch(home, /bottom-nav-panel-title">بیشتر<\/p><a href="\/articles">/);
  assert.ok(home.includes('href="https://t.me/+d8bjXpM3ams1YTFk"'));
  assert.ok(home.includes('href="/about"'));
  assert.ok(home.includes('href="/chapter-three"'));
});
