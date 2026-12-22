import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PANEL_HTML } from "../src/panel.js";
import { editorialMenuFor } from "../src/member-panel.js";

const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const dashboardApi = index.slice(
  index.indexOf('path === "/api/dashboard/summary"'),
  index.indexOf('path === "/api/auth/change-password"', index.indexOf('path === "/api/dashboard/summary"'))
);

test("editorial menus use the members-dashboard heading pattern", () => {
  assert.match(PANEL_HTML, /\.workspace\{grid-template-columns:minmax\(0,1fr\);max-width:1120px/);
  assert.match(PANEL_HTML, /\.sidebar\{position:static;width:100%;box-sizing:border-box;background:#ffffff14;border:1px solid #ffffff33;border-radius:16px;padding:14px/);
  assert.match(PANEL_HTML, /\.sidebar nav\{display:grid;grid-template-columns:1fr;gap:9px\}/);
  assert.match(PANEL_HTML, /\.sidebar nav>button,\.sidebar \.nav-group summary\{width:100%;box-sizing:border-box;min-height:50px;background:#fff;color:#013765/);
  assert.match(PANEL_HTML, /\.sidebar \.nav-group\[open\] summary\{background:#daa521;border-color:#daa521;color:#2c2100\}/);
  assert.match(PANEL_HTML, /\.sidebar \.nav-group-items button\{[^}]*background:#dbeafe;color:#0b3d66;border:1px solid #93c5fd/);
  assert.match(PANEL_HTML, /\.sidebar \.nav-group-items button\.on\{background:#2563eb;border-color:#2563eb;color:#fff\}/);
  assert.match(PANEL_HTML, /fa\(groupNo\)\+"\. "\+group\.label/);
  assert.match(PANEL_HTML, /fa\(groupNo\)\+"-"\+fa\(idx\+1\)\+"\. "\+t\.label/);
  assert.doesNotMatch(PANEL_HTML, /\.workspace\{grid-template-columns:280px/);
});

test("editorial heading home and each subsection are separate pages", () => {
  assert.match(PANEL_HTML, /menuHome:true/);
  // خانه سربرگ‌ها فقط خود /panel است؛ /panel/dashboard زیرصفحه پیشخوان است.
  assert.match(PANEL_HTML, /S\.menuHome=!S\.page&&\(path==="\/panel"\|\|path==="\/panel\/"\);if\(S\.menuHome\)S\.tab="dashboard"/);
  assert.match(PANEL_HTML, /welcomeBox\.appendChild\(sidebar\)/);
  assert.match(PANEL_HTML, /بازگشت به سربرگ‌های تحریریه/);
  assert.match(PANEL_HTML, /class:"workspace editorial-subpage"/);
  assert.match(PANEL_HTML, /if\(menuHome\)return;var sub=/);
  assert.match(PANEL_HTML, /function setTab\(tab,replace\)\{S\.menuHome=false;/);
  assert.match(PANEL_HTML, /S\.closedNavGroup!==group\.id/);
});

test("every role gets only its own editorial headings", () => {
  const editorial = ["admin","auditor","chief_editor","dept_business_editor","dept_citizenship_editor","dept_education_editor","dept_international_editor","dept_multimedia_editor","dept_other_editor","dept_society_editor","desk_editor","development_manager","fact_checker","managing_director","media_manager","multimedia_producer","provincial_coordinator","provincial_reporter","reporter","research_evaluation_manager","researcher","scientific_collaborator","seo_editor","volunteer_writer"];
  assert.equal(editorial.length, 24);
  for (const role of editorial) {
    const menu = editorialMenuFor({ roles: [role], departmentDeskIds: [], panelAccess: [] });
    assert.ok(menu.length >= 4, role);
    assert.ok(menu.every(g => g.label && g.items.length), role);
  }
  for (const role of ["finance_manager","employee","finance_officer","finance_support_manager","technical_support"]) {
    assert.deepEqual(editorialMenuFor({ roles: [role], departmentDeskIds: [], panelAccess: [] }), [], role);
  }
});

test("published statistics cover every section and department for every editorial role", () => {
  // آمار منتشرشده در هر سه دامنه (سراسری، دپارتمان، شخصی) یکسان است.
  assert.equal((dashboardApi.match(/env\.DB\.prepare\(publishedByDeskSql\)\.all\(\)/g) || []).length, 3);
  for (const fragment of [
    "'rights','society','education-public','economy','multimedia','world','daily-report','other'",
    "a.status IN ('published','corrected')",
    "COALESCE(a.content_type,'news')='news'",
    "'__articles__','articles','مقالات'",
    "content_type='article'",
    "published_count",
  ]) assert.ok(dashboardApi.includes(fragment), fragment);
  assert.doesNotMatch(dashboardApi, /LEFT JOIN articles a ON a\.desk_id=d\.id WHERE d\.is_active=1 AND d\.id IN/);
  // آمار فقط published_count است؛ نام مستعار قدیمی article_count برنمی‌گردد.
  assert.doesNotMatch(dashboardApi, /article_count/);
  assert.match(PANEL_HTML, /گزارش آماری خبرهای منتشرشده همه بخش‌ها و دپارتمان‌ها/);
  assert.match(PANEL_HTML, /publishedTotal/);
  assert.match(PANEL_HTML, /برای هر نقش تحریریه نمایش داده می‌شود/);
  assert.doesNotMatch(PANEL_HTML, /مطالب ثبت‌شده به تفکیک دپارتمان/);
});

test("department statistics have readable pie and column charts on mobile", () => {
  assert.match(PANEL_HTML, /نمودار دایره‌ای سهم بخش‌ها/);
  assert.match(PANEL_HTML, /conic-gradient/);
  assert.match(PANEL_HTML, /pie-legend-item/);
  assert.match(PANEL_HTML, /نمودار ستونی شمار منتشرشده‌ها/);
  assert.match(PANEL_HTML, /column-chart/);
  assert.match(PANEL_HTML, /column-bar/);
  assert.match(PANEL_HTML, /@media\(max-width:760px\)\{\.stats-charts\{grid-template-columns:1fr\}/);
  assert.match(PANEL_HTML, /overflow-x:auto/);
});

test("every role greeting title is respectful and exact", () => {
  const migration = readFileSync(new URL("../migrations/0200_respectful_role_titles.sql", import.meta.url), "utf8");
  const updates = migration.match(/UPDATE roles SET title='[^']*محترم[^']*' WHERE code='[^']+';/g) || [];
  assert.equal(updates.length, 29);
  assert.match(migration, /UPDATE roles SET title='دبیر محترم دپارتمان بین‌الملل' WHERE code='dept_international_editor'/);
  assert.match(index, /dept_international_editor: "دبیر محترم دپارتمان بین‌الملل"/);
  assert.match(index, /title: respectfulRoleTitle\(x\.code, x\.title\)/);
  const map = index.slice(index.indexOf("const RESPECTFUL_ROLE_TITLES"), index.indexOf("function respectfulRoleTitle"));
  assert.equal((map.match(/محترم/g) || []).length, 29);
});
