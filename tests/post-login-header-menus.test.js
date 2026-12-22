import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MEMBER_PANEL_HTML, editorialMenuFor } from "../src/member-panel.js";
import { FINANCE_PANEL_HTML } from "../src/finance-panel.js";
import { TICKETS_PANEL_HTML } from "../src/tickets.js";
import { PANEL_HTML } from "../src/panel.js";

const memberSource = readFileSync(new URL("../src/member-panel.js", import.meta.url), "utf8");

test("هدر صفحات پس از ورود مانند هدر اصلی سایت است", () => {
  for (const html of [MEMBER_PANEL_HTML, FINANCE_PANEL_HTML, TICKETS_PANEL_HTML, PANEL_HTML]) {
    assert.match(html, /site-masthead/);
    assert.match(html, /پایگاه خبری حقوق ملت/);
    assert.match(html, /Third Chapter News Agency/);
    assert.match(html, /advocate-scales\.png/);
  }
});

test("کلمه رایگان در سمت و خوشامد نمی‌آید", () => {
  assert.doesNotMatch(memberSource, /همکار افتخاری و رایگان/);
  assert.match(memberSource, /employment_label:.*همکار افتخاری"/);
});

test("صفحه فرود دو دسته پیشخوان و تحریریه دارد", () => {
  assert.match(MEMBER_PANEL_HTML, /menu-categories/);
  assert.match(MEMBER_PANEL_HTML, /دسته پیشخوان من/);
  assert.match(MEMBER_PANEL_HTML, /دسته بخش تحریریه/);
  assert.match(MEMBER_PANEL_HTML, /editorial_menu/);
});

test("منوی تحریریه بر اساس نقش فعال کامل و محدود است", () => {
  const dept = editorialMenuFor({ roles: ["dept_international_editor"], departmentDeskIds: ["d1"], panelAccess: [] });
  const deptLabels = dept.flatMap(g => g.items.map(i => i.label));
  assert.ok(deptLabels.includes("تولید خبر"));
  assert.ok(deptLabels.includes("ثبت هزینه ایاب‌وذهاب و مأموریت"));
  assert.ok(!deptLabels.includes("کاربران"));
  assert.ok(!deptLabels.includes("تلگرام"));

  const admin = editorialMenuFor({ roles: ["admin"], departmentDeskIds: [], panelAccess: [] });
  const adminLabels = admin.flatMap(g => g.items.map(i => i.label));
  for (const label of ["نمای کلی","تولید خبر","فهرست خبرها","رادار خبری","ارجاع به دپارتمان","تلگرام","اینستاگرام","منابع","کاربران","تحلیل سایت و اخبار","ساختار سازمانی","حساب کاربری"]) {
    assert.ok(adminLabels.includes(label), label);
  }

  assert.deepEqual(editorialMenuFor({ roles: ["finance_manager"], departmentDeskIds: [], panelAccess: [] }), []);
});
