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

test("panel load: assignment label helper is defined for every role and view", () => {
  // ایراد ۶ دی ۱۴۰۵: اصلاح منوی ارجاع برچسب assignmentLabel را در
  // appView و usersView به کار برد، جایی که تعریف نشده بود؛ بارگذاری
  // پنل برای کاربر واردشده با خطای ارجاع متوقف و صفحه «خطا در
  // بارگذاری پنل رخ داد» نشان داده شد. برچسب باید از تابع مشترک بیاید.
  const panel = PANEL_HTML;
  assert.match(panel, /function assignmentMenuLabel\(roles\)\{/);
  assert.match(panel, /assignments:assignmentMenuLabel\(\)/);
  assert.match(panel, /\["assignments",assignmentMenuLabel\(\)\]/);
  const menuFn = panel.slice(
    panel.indexOf("function editorialMenuForClient(user){"),
    panel.indexOf("function serverEditorialMenu(){"),
  );
  const outside = panel.replace(menuFn, "");
  assert.ok(!/\bassignmentLabel\b/.test(outside),
    "bare assignmentLabel must not be used outside editorialMenuForClient");

  const constants = panel.match(/var EDITORIAL_MANAGER_ROLES=\[[^\]]*\];/)[0]
    + panel.match(/var EDITORIAL_DEPT_ROLES=\[[^\]]*\];/)[0];
  const helper = panel.slice(
    panel.indexOf("function assignmentMenuLabel(roles){"),
    panel.indexOf("function editorialMenuForClient(user){"),
  );
  const labelFor = new Function(
    "S",
    constants + helper + "return assignmentMenuLabel;",
  )({ user: { roles: [] } });
  assert.equal(labelFor(["dept_citizenship_editor"]), "سفارش کار و پیگیری");
  assert.equal(labelFor(["dept_society_editor"]), "سفارش کار و پیگیری");
  for (const role of ["admin", "chief_editor", "managing_director",
    "media_manager", "development_manager", "desk_editor"]) {
    assert.equal(labelFor([role]), "ارجاعات سردبیر", role);
  }
  for (const role of ["reporter", "provincial_reporter",
    "provincial_coordinator", "volunteer_writer", "auditor",
    "finance_manager", "employee", "technical_support"]) {
    assert.equal(labelFor([role]), "مأموریت‌های من", role);
  }
  assert.equal(labelFor([]), "مأموریت‌های من");
  assert.equal(labelFor(undefined), "مأموریت‌های من");
});
