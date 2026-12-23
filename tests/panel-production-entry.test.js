import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

function loadReturnPath() {
  const start = panel.indexOf("function safePanelReturnPath(");
  const end = panel.indexOf("function chooseRole(");
  assert.ok(start > 0 && end > start);
  const code = panel.slice(start, end);
  return new Function(`${code}; return { safePanelReturnPath };`)();
}

test("expired login on the production page returns to the production page", () => {
  const { safePanelReturnPath } = loadReturnPath();
  assert.equal(safePanelReturnPath("/panel/publication", ""), "/panel/publication");
  assert.equal(safePanelReturnPath("/panel/workflow/automatic", ""), "/panel/workflow/automatic");
  assert.equal(safePanelReturnPath("/panel/articles", "?status=draft"), "/panel/articles?status=draft");
});

test("fresh login and unsafe destinations fall back to the members dashboard", () => {
  const { safePanelReturnPath } = loadReturnPath();
  assert.equal(safePanelReturnPath("/panel", ""), "/panel/members");
  assert.equal(safePanelReturnPath("/panel/", ""), "/panel/members");
  assert.equal(safePanelReturnPath("https://evil.example/panel/publication", ""), "/panel/members");
  assert.equal(safePanelReturnPath("//evil.example", ""), "/panel/members");
  assert.equal(safePanelReturnPath("/panel/invite/secret-token", ""), "/panel/members");
  assert.equal(safePanelReturnPath("/panel/publication", "?next=https://evil.example"), "/panel/publication");
});

test("login and role choice use the safe return destination, not a fixed page", () => {
  assert.ok(panel.includes("window.location.assign(afterLoginDestination())"));
  assert.ok(!panel.includes('window.location.assign("/panel/members")'));
});

test("signed-in user sees a session check, not the login form, while auth resolves", () => {
  assert.ok(panel.includes("authChecking:true"));
  assert.ok(panel.includes("در حال بررسی نشست ورود…"));
  assert.ok(panel.includes('credentials:"same-origin"'));
});

test("production home does not auto-open any ready article such as Jazmourian", () => {
  assert.ok(!panel.includes("automaticEditorOpened"));
  const loadRuns = panel.slice(panel.indexOf("function loadRuns()"), panel.indexOf("function startWorkflow("));
  assert.ok(!loadRuns.includes('openPage("articles","edit"'));
});
