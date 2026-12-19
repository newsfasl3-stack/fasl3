import test from "node:test";
import assert from "node:assert/strict";
import { PANEL_HTML } from "../src/panel.js";

// تابع سمت مرورگر را از خود پنل بیرون می‌کشیم و روی یک textarea ساختگی اجرا می‌کنیم.
const src = PANEL_HTML.match(/function toggleSubheading\(ta\)\{[\s\S]*?\n\}/)[0];
const toggle = new Function(`${src}; return toggleSubheading;`)();
const fake = (value, s, e = s) => ({
  value, selectionStart: s, selectionEnd: e,
  focus() {}, setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; },
  dispatchEvent() { this.fired = true; }
});
const Event = class {};
globalThis.Event = Event;

test("دکمهٔ میان‌تیتر ## را به ابتدای خط جاری اضافه و با زدن دوباره برمی‌دارد", () => {
  const ta = fake("بند اول.\nسابقه قانونی\nبند دوم.", 12);
  toggle(ta);
  assert.equal(ta.value, "بند اول.\n## سابقه قانونی\nبند دوم.");
  assert.ok(ta.fired);
  toggle(ta);
  assert.equal(ta.value, "بند اول.\nسابقه قانونی\nبند دوم.");
});

test("چند خط انتخاب‌شده همه میان‌تیتر می‌شوند و علامت ### به ## یکدست می‌شود", () => {
  const ta = fake("الف\n### ب\nج", 0, 6);
  toggle(ta);
  assert.equal(ta.value, "## الف\n## ب\nج");
});

test("دکمه در هر دو فرم ثبت دستی (خبر و مقاله) گذاشته شده است", () => {
  assert.ok(PANEL_HTML.includes('bodyField("متن کامل",body)'));
  assert.ok(PANEL_HTML.includes('bodyField("متن مقاله",mBody)'));
});
