import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const dashboard = panel.slice(panel.indexOf("function dashboardView"), panel.indexOf("function analyticsView"));

test("overview top row is a single primary production action plus stats refresh", () => {
  assert.ok(dashboard.includes('setTab("publication")'));
  assert.ok(dashboard.includes('"تولید خبر"'));
  assert.ok(dashboard.includes('"به‌روزرسانی آمار"'));
  for (const removed of ["+ ثبت دستی خبر", "+ ثبت سوژه", '"فهرست خبرها"', '"فهرست سوژه‌ها"']) {
    assert.ok(!dashboard.includes(removed), `dashboard still has ${removed}`);
  }
  // manual entry and subject registration stay reachable from their own pages/nav
  assert.ok(panel.includes('"+ ثبت سوژه جدید"'));
  assert.ok(panel.includes('"ثبت خبر دستی"'));
});

test("theme selector lives on the account page and only the theme persists in localStorage", () => {
  assert.ok(!panel.includes('h("div",{class:"sidebar-label"},["پوسته پنل"])'));
  const account = panel.slice(panel.indexOf("function accountView"), panel.indexOf("function editorialReviewView"));
  assert.ok(account.includes('"پوسته پنل"'));
  assert.ok(panel.includes('localStorage.getItem("fasl3-panel-theme")'));
  assert.ok(panel.includes('localStorage.setItem("fasl3-panel-theme",v)'));
  // auth token remains session-only
  assert.ok(panel.includes("sessionStorage.setItem(k,v)"));
  assert.ok(!panel.includes('localStorage.setItem("t"'));
});

test("every nav tab and menu group has a suitable inline SVG icon", () => {
  const tabs = ["dashboard","publication","ideas","radar","articles","factcheck","finalapproval","editorialreview","smart","telegram","assignments","sources","desks","account","users","analytics","organization","chat"];
  const groups = ["editorial","queues","monitoring","communications","management"];
  for (const id of [...tabs, ...groups]) {
    assert.ok(new RegExp(`\\b${id}:'<`).test(panel), `missing icon for ${id}`);
  }
  assert.ok(panel.includes('stroke="currentColor"'));
  assert.ok(panel.includes("navIcon(t.id)"));
  assert.ok(panel.includes("navIcon(group.id)"));
  assert.ok(panel.includes('navIcon("dashboard")'));
  // no blank placeholder squares from the old generic :before rules
  assert.ok(!panel.includes('content:"▦"'));
  assert.ok(panel.includes(".nav-ico svg"));
});

test("editor assignments have their own numbered header", () => {
  assert.ok(panel.includes('{id:"assignments",label:"ارجاعات سردبیر",items:[{id:"assignments",label:"ارجاع به دپارتمان",scope:"department"},{id:"assignments",label:"ارجاع به خبرنگاران و رابطان",scope:"reporters"}]}'));
  assert.ok(!panel.includes('{id:"communications",label:"ارتباطات و کانال‌ها",items:["telegram","instagram","assignments","chat"]}'));
  assert.ok(panel.includes('assignmentsView(main,true,S.assignmentScope)'));
});
