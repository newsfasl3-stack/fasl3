import test from "node:test";
import assert from "node:assert/strict";
import { FINANCE_PANEL_HTML } from "../src/finance-panel.js";
import { MEMBER_PANEL_HTML } from "../src/member-panel.js";
import { TICKETS_PANEL_HTML } from "../src/tickets.js";
import { PANEL_HTML } from "../src/panel.js";

// ایراد ۶ دی ۱۴۰۵: یک خطای نحوی در اسکریپت درون‌خطی صفحه مدیریت مالی
// کل اسکریپت را از کار انداخت و صفحه برای مدیر سامانه روی «در حال
// بررسی دسترسی مالی…» گیر کرد، بدون هیچ پیام خطایی. هر اسکریپت
// درون‌خطی پنل باید از نظر نحوی سالم باشد تا چنین گیرکردنی تکرار نشود.
const pages = [
  ["finance", FINANCE_PANEL_HTML],
  ["members", MEMBER_PANEL_HTML],
  ["tickets", TICKETS_PANEL_HTML],
  ["panel", PANEL_HTML],
];

for (const [name, html] of pages) {
  test(`${name} panel inline scripts are syntactically valid`, () => {
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    assert.ok(scripts.length > 0, `${name} page has inline scripts`);
    for (const [index, script] of scripts.entries()) {
      assert.doesNotThrow(
        () => new Function(script),
        `${name} inline script ${index} must parse`,
      );
    }
  });
}

test("finance panel has a loading watchdog with a clear Persian error", () => {
  assert.match(FINANCE_PANEL_HTML, /بارگذاری مدیریت مالی کامل نشد/);
  assert.match(FINANCE_PANEL_HTML, /تلاش دوباره/);
});
