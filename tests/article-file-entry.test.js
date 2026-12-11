import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

// تابع‌های ورود به پرونده را از همان متن واقعی پنل بیرون می‌کشیم و با stub اجرا می‌کنیم.
function loadEntryHelpers() {
  const start = panel.indexOf("var ARTICLE_EDIT_STAGE_STATUSES=");
  const end = panel.indexOf("function setTab(tab,replace){");
  assert.ok(start > 0 && end > start, "helper block must exist in panel.js");
  const code = panel.slice(start, end);
  const calls = [];
  const store = new Map([["returnWorkflowMode", "automatic"]]);
  const mem = (key, value) => {
    if (value === undefined) return store.get(key) ?? null;
    if (value === null) store.delete(key); else store.set(key, value);
    return null;
  };
  const openPage = (type, action, id) => calls.push({ type, action, id });
  const api = new Function("mem", "openPage", `${code}; return { articleFileTarget, openArticleFile };`);
  return { ...api(mem, openPage), calls, store };
}

test("ready-to-edit article statuses open the edit stage, not the detail page", () => {
  const { articleFileTarget, openArticleFile, calls } = loadEntryHelpers();
  for (const status of ["editing", "seo_review", "approved"]) {
    assert.equal(articleFileTarget(status), "edit", status);
    openArticleFile("article-1", status);
  }
  assert.deepEqual(calls, ["editing", "seo_review", "approved"].map(() => ({ type: "articles", action: "edit", id: "article-1" })));
});

test("empty, in-generation, and final articles keep the detail page", () => {
  const { articleFileTarget, openArticleFile, calls } = loadEntryHelpers();
  for (const status of ["draft", "fact_check", "published", "corrected", "archived", "", undefined, null, "unknown"]) {
    assert.equal(articleFileTarget(status), "detail", String(status));
  }
  openArticleFile("article-2", "published");
  assert.deepEqual(calls, [{ type: "articles", action: "detail", id: "article-2" }]);
});

test("entering an article file clears a stale automatic-return flag and keeps the article id", () => {
  const { openArticleFile, calls, store } = loadEntryHelpers();
  openArticleFile("article-3", "editing");
  assert.equal(store.has("returnWorkflowMode"), false);
  assert.equal(calls[0].id, "article-3");
});

test("missing article id never navigates", () => {
  const { openArticleFile, calls } = loadEntryHelpers();
  openArticleFile("", "editing");
  openArticleFile(null, "editing");
  assert.equal(calls.length, 0);
});

test("both 'enter article file' buttons use the shared helper with the article status", () => {
  const buttons = panel.split("\n").filter((line) => line.includes('["ورود به پرونده خبر"]'));
  assert.equal(buttons.length, 2);
  for (const line of buttons) {
    assert.ok(line.includes("openArticleFile(item.article_id,item.article_status)"));
    assert.ok(!line.includes('openPage("articles","detail"'));
  }
});

test("automatic flow behavior stays unchanged: auto-open editor, three human actions, edit-bound card button", () => {
  assert.ok(panel.includes('mem("automaticEditorOpened:"+ready.article_id,"1");mem("returnWorkflowMode","automatic");openPage("articles","edit",ready.article_id)'));
  assert.ok(panel.includes('mem("returnWorkflowMode","automatic");openPage("articles","edit",w.article_id)'));
  assert.ok(panel.includes("فقط ویرایش خبر و دستور انتشار اقدام انسانی هستند."));
});
