import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("finance API is mounted only after normal user authentication", () => {
  const index = read("../src/index.js");
  const auth = index.indexOf('if (!actor) return json({ error: "برای دسترسی به این بخش باید وارد شوید." }, 401);');
  const route = index.indexOf('if (path.startsWith("/api/finance")) return financeFetch(req, env, actor);');
  assert.ok(auth >= 0 && route > auth);
  assert.match(index, /import \{ financeFetch \} from "\.\/finance\.js";/);
});

test("finance panel route is matched before the generic panel route", () => {
  const worker = read("../src/worker.js");
  const specific = worker.indexOf('pathname === "/panel/finance"');
  const generic = worker.indexOf('pathname === "/panel" || pathname.startsWith("/panel/")');
  assert.ok(specific >= 0 && generic > specific);
  assert.match(worker, /FINANCE_PANEL_HTML/);
});

test("panel offers finance entry and finance view remains permission-gated", () => {
  const panel = read("../src/panel.js");
  const finance = read("../src/finance.js");
  const financeUi = read("../src/finance-panel.js");
  assert.match(panel, /href:"\/panel\/finance"/);
  assert.match(finance, /permissionGranted\(db, actor, code\)/);
  assert.match(finance, /fin\.payment\.approve/);
  assert.match(finance, /fin\.payment\.record_tx/);
  assert.match(finance, /FINANCE_BOOTSTRAP_TOKEN/);
  assert.match(financeUi, /@media\(max-width:700px\)/);
  assert.match(financeUi, /sessionStorage\.getItem\("t"\)/);
});

test("no admin-role shortcut or fabricated default rate is introduced", () => {
  const finance = read("../src/finance.js");
  assert.doesNotMatch(finance, /if\s*\(\s*\(actor\.roles\s*\|\|\s*\[\]\)\.includes\("admin"\)\s*\)\s*return\s+true/);
  assert.match(finance, /نرخ‌نامه مصوب و معتبر پیدا نشد/);
  assert.match(finance, /هیچ نقش یا کاربری به‌طور خودکار مجوز مالی نگرفت/);
});
