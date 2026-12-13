import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("dashboard shortcuts open dedicated article and idea pages", () => {
  assert.match(panel, /openPage\("articles","new"\)/);
  assert.match(panel, /openPage\("ideas","new"\)/);
  assert.match(panel, /openPage\("articles","list"\)/);
  assert.match(panel, /openPage\("ideas","list"\)/);
});

test("editorial workbench is the single production page", () => {
  const start = panel.indexOf("function publicationWorkspaceView(box)");
  const end = panel.indexOf("function appView()", start);
  assert.ok(start >= 0 && end > start, "workspace function exists");
  const workspace = panel.slice(start, end);
  assert.doesNotMatch(workspace, /section\("ws-/);
  for (const label of ["تولید خبر","ثبت خبر دستی"]) assert.ok(workspace.includes(label), label);
  assert.match(workspace, /automaticWorkflowView\(box,automation\)/);
  assert.doesNotMatch(workspace, /openWorkflow\(x\[0\]\)/);
});

test("standalone pages support direct navigation and browser history", () => {
  assert.match(panel, /function pageFromPath\(\)/);
  assert.match(panel, /function pageFromPathFromUrl\(url\)/);
  assert.match(panel, /window\.addEventListener\("popstate"/);
  assert.match(panel, /window\.history\.pushState\(\{panelPage:S\.page\}/);
});
