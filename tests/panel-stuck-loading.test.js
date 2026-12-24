import test from "node:test";
import assert from "node:assert/strict";
import { FINANCE_PANEL_HTML } from "../src/finance-panel.js";
import { MEMBER_PANEL_HTML } from "../src/member-panel.js";
import { TICKETS_PANEL_HTML } from "../src/tickets.js";

for (const [name, html] of [["finance", FINANCE_PANEL_HTML], ["members", MEMBER_PANEL_HTML], ["tickets", TICKETS_PANEL_HTML]]) {
  test(`${name} panel requests time out instead of loading forever`, () => {
    assert.match(html, /new AbortController\(\)/);
    assert.match(html, /ctrl\.abort\(\)\},15000\)/);
    assert.match(html, /پاسخ سامانه دیر شد/);
  });
  test(`${name} panel load failure replaces loading state with retry`, () => {
    assert.match(html, /function showLoadError\(e\)/);
    assert.match(html, /data-action="retry-load"/);
    assert.match(html, /تلاش دوباره/);
    assert.match(html, /else showLoadError\(e\)/);
  });
}
test("finance refresh tap gives instant feedback", () => {
  assert.match(FINANCE_PANEL_HTML, /در حال به‌روزرسانی…/);
});
