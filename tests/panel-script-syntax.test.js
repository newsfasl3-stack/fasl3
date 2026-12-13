import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

// ۲۲ آذر ۱۴۰۵: یک پرانتز جاافتاده در دکمه «تولید مجدد» (PR #341) کل
// اسکریپت پنل را از نظر نحوی خراب کرد و صفحه پنل برای شهرام سفید شد،
// در حالی که سرور HTTP 200 می‌داد و همه تست‌ها سبز بودند. این تست هر
// اسکریپت داخل پنل را تجزیه و مسیر رندر اولیه را اجرا می‌کند تا پنل
// سفید دیگر منتشر نشود.

function panelScripts() {
  const scripts = [...panel.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1]);
  assert.ok(scripts.length >= 2, "guard and main panel scripts present");
  return scripts;
}

test("every inline panel script parses without syntax errors", () => {
  for (const script of panelScripts()) {
    assert.doesNotThrow(() => new Function(script));
  }
});

test("panel has a load-error fallback instead of a blank page", () => {
  assert.match(panel, /showPanelLoadError/);
  assert.match(panel, /بازخوانی صفحه/);
});

test("panel initial render path executes and fills #app", () => {
  const main = panelScripts().at(-1);
  const makeEl = (tag) => ({
    tagName: (tag || "div").toUpperCase(),
    children: [],
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    appendChild(c) { this.children.push(c); return c; },
    append(...cs) { cs.forEach((c) => this.children.push(c)); },
    removeChild() {},
    remove() {},
    setAttribute(k, v) { this[k] = v; },
    getAttribute(k) { return this[k] ?? null; },
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => makeEl(),
    querySelectorAll: () => [],
    closest: () => null,
    focus() {},
    click() {},
    set textContent(v) { this._text = v; this.children = []; },
    get textContent() { return this._text || ""; },
    set innerHTML(v) { this._html = v; this.children = v ? [makeEl()] : []; },
    get innerHTML() { return this._html || ""; },
  });
  const app = makeEl("div");
  const toast = makeEl("div");
  const documentStub = {
    getElementById: (id) => (id === "app" ? app : id === "toast" ? toast : makeEl()),
    createElement: (t) => makeEl(t),
    createTextNode: (t) => ({ textContent: t }),
    querySelector: () => makeEl(),
    querySelectorAll: () => [],
    documentElement: makeEl("html"),
    body: makeEl("body"),
    addEventListener() {},
  };
  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  const windowStub = {
    location: { pathname: "/panel", search: "", origin: "https://faslesevom.ir", href: "https://faslesevom.ir/panel" },
    history: { pushState() {}, replaceState() {} },
    addEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
  };
  const run = new Function(
    "document", "window", "location", "history", "sessionStorage", "localStorage", "fetch", "navigator",
    main,
  );
  run(
    documentStub,
    windowStub,
    windowStub.location,
    windowStub.history,
    storage,
    storage,
    () => Promise.reject(new Error("no network in test")),
    { userAgent: "test" },
  );
  assert.ok(app.children.length > 0, "initial render fills #app (login view)");
});
