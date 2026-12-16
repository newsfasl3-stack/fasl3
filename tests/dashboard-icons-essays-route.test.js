import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
test("essays tab is a valid panel route, not publication fallback", () => {
  assert.ok(panel.includes('var PANEL_TABS=["dashboard","publication","essays"'));
  assert.ok(panel.includes('else if(S.tab==="essays")essaysView(main)'));
});
test("every dashboard stat card has an icon", () => {
  for (const label of ["مطالب منتشرشده","پیش‌نویس‌ها","مطالب در گردش بررسی","پرونده سوژه در انتظار تصمیم","سوژه‌های واجد شرایط رادار","منتظر تأیید انتشار","صف مدیر (در انتظار تأیید دوگانه)"])
    assert.ok(panel.includes(`"${label}":`), label);
  assert.ok(panel.includes('ico.classList.add("dashboard-metric-icon")'));
});
test("dashboard icons are inline SVG in the corner box, no blank glyph pseudo-elements", () => {
  assert.ok(!panel.includes(".dashboard-metric:before"));
  assert.ok(panel.includes(".dashboard-metric:nth-child(7) .dashboard-metric-icon"));
  assert.ok(panel.includes(".dashboard-metric:nth-child(8) .dashboard-metric-icon"));
  assert.ok(panel.includes("finalapproval:'<circle"));
  assert.ok(panel.includes("editorialreview:'<path"));
});
