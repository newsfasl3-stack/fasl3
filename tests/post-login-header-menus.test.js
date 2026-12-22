import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MEMBER_PANEL_HTML, editorialMenuFor } from "../src/member-panel.js";
import { FINANCE_PANEL_HTML } from "../src/finance-panel.js";
import { TICKETS_PANEL_HTML } from "../src/tickets.js";
import { PANEL_HTML } from "../src/panel.js";

const memberSource = readFileSync(new URL("../src/member-panel.js", import.meta.url), "utf8");

test("هدر صفحات پس از ورود عین هدر اصلی سایت است", () => {
  for (const html of [MEMBER_PANEL_HTML, FINANCE_PANEL_HTML, TICKETS_PANEL_HTML, PANEL_HTML]) {
    assert.ok(html.includes('data-header-version="main-site-20261222"') || html.includes('data-header-version=\\"main-site-20261222\\"'));
    assert.match(html, /panel-utility/);
    assert.match(html, /رسانه‌ای برای حقوق ملت و جامعه/);
    assert.match(html, /site-masthead/);
    assert.match(html, /پایگاه خبری حقوق ملت/);
    assert.match(html, /Third Chapter News Agency/);
    assert.match(html, /advocate-scales\.png/);
    assert.match(html, /panel-site-search/);
    assert.match(html, /جست‌وجو در خبرها/);
    assert.match(html, /panel-navbar/);
    for (const desk of ["حقوق شهروندی","حقوق و جامعه","آموزش حقوقی","حقوق کسب‌وکار و اقتصاد","چندرسانه‌ای","بین‌الملل","گزارش روز","مقالات"]) assert.ok(html.includes(desk), desk);
    assert.match(html, /panel-pagebar/);
  }
  const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
  assert.match(worker, /"cache-control": "no-store, no-cache, must-revalidate"/);
  assert.match(worker, /"pragma": "no-cache"/);
  assert.match(worker, /form-action 'self'/);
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

test("همه نقش‌ها یک‌به‌یک منوی درست خود را می‌گیرند", () => {
  const editorial = ["admin","auditor","chief_editor","dept_business_editor","dept_citizenship_editor","dept_education_editor","dept_international_editor","dept_multimedia_editor","dept_other_editor","dept_society_editor","desk_editor","development_manager","fact_checker","managing_director","media_manager","multimedia_producer","provincial_coordinator","provincial_reporter","reporter","research_evaluation_manager","researcher","scientific_collaborator","seo_editor","volunteer_writer"];
  for (const role of editorial) {
    const menu = editorialMenuFor({ roles: [role], departmentDeskIds: [], panelAccess: [] });
    assert.ok(menu.length >= 4, role);
    assert.ok(menu.flatMap(g => g.items.map(i => i.label)).includes("تولید خبر"), role);
  }
  for (const role of ["finance_manager","employee","finance_officer","finance_support_manager","technical_support"]) {
    assert.deepEqual(editorialMenuFor({ roles: [role], departmentDeskIds: [], panelAccess: [] }), [], role);
  }
  const development = editorialMenuFor({ roles: ["development_manager"], departmentDeskIds: [], panelAccess: [] });
  assert.equal(development.length, 8);
  assert.ok(development.flatMap(g => g.items.map(i => i.label)).includes("کاربران"));
  const reporter = editorialMenuFor({ roles: ["reporter"], departmentDeskIds: [], panelAccess: [] });
  const reporterLabels = reporter.flatMap(g => g.items.map(i => i.label));
  assert.ok(!reporterLabels.includes("تلگرام") && !reporterLabels.includes("کاربران"));
  assert.ok(reporterLabels.includes("ثبت هزینه ایاب‌وذهاب و مأموریت"));
});

test("دو دسته در موبایل تک‌ستونه و پاسخ کهنه استفاده نمی‌شود", () => {
  assert.match(MEMBER_PANEL_HTML, /\.menu-categories\{display:grid;grid-template-columns:1fr/);
  assert.match(MEMBER_PANEL_HTML, /cache:"no-store"/);
  assert.match(MEMBER_PANEL_HTML, /editorialGroups/);
});

test("هدر موبایل همه صفحات پس از ورود مرتب و بدون سرریز است", () => {
  for (const html of [MEMBER_PANEL_HTML, FINANCE_PANEL_HTML, TICKETS_PANEL_HTML, PANEL_HTML]) {
    assert.match(html, /\.site-masthead\{[^}]*padding:0!important/);
    assert.match(html, /\.panel-navbar\{background:#fff/);
    assert.match(html, /@media\(max-width:700px\)\{[\s\S]*\.panel-pagebar-inner\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
    assert.match(html, /\.panel-pagebar \.header-actions\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
    assert.match(html, /\.panel-pagebar #role-switch\{grid-column:1\/-1;width:100%\}/);
    assert.match(html, /masthead-title/);
  }
});
