import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// سربرگ موبایل پنل (گزارش شهرام، ۲۳ آذر ۱۴۰۵: «صفحه بهم ریخته است»):
// گزینشگر نقش در ردیف سربرگ فشرده می‌شد، «فصل سوم» و زیرعنوان دوخطی
// می‌شدند و دکمه خروج از لبه بریده می‌شد.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const header = readFileSync(new URL("../src/panel-header.js", import.meta.url), "utf8");

test("panel title and subtitle never wrap", () => {
  assert.ok(panel.includes("header h1{font-size:20px;line-height:1.4;margin:0;font-weight:800;white-space:nowrap}"));
  assert.ok(header.includes(".site-brand-text strong{font-size:16px;color:#fff;white-space:nowrap}"));
  assert.ok(header.includes(".site-brand-text small{font-size:11px;color:#cfe0ee;white-space:nowrap}"));
  assert.ok(header.includes('class="site-brand-text"'));
});

test("role switcher takes its own full-width row on mobile", () => {
  assert.ok(panel.includes("@media(max-width:850px){.role-view{order:3;flex:1 1 100%;width:100%}"));
  assert.ok(panel.includes(".role-view-select{flex:1 1 auto;min-width:0;width:auto}"));
});

test("header wraps instead of overflowing", () => {
  assert.ok(panel.includes("header{display:flex;flex-wrap:wrap;"));
  assert.ok(panel.includes(".header-actions .btn{flex:0 0 auto;white-space:nowrap}"));
  assert.ok(panel.includes(".header-actions{display:flex;align-items:center;gap:10px;flex:1 1 auto;min-width:0;justify-content:flex-end;flex-wrap:wrap}"));
});

test("bulk bar and cards cannot overflow mobile width", () => {
  assert.ok(panel.includes(".drafts-delete-bar .btn{flex:1 1 100%}"));
  assert.ok(panel.includes("img,table{max-width:100%}"));
});
