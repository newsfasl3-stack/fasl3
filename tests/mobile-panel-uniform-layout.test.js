import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const panel = await readFile(new URL("../src/panel.js", import.meta.url), "utf8");

test("all panel button bars are uniform equal-size grids", () => {
  assert.ok(panel.includes(".bar{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr))"));
  assert.ok(panel.includes(".bar{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}"), "mobile bars must be two equal columns");
  assert.ok(panel.includes(".bar>*:last-child:nth-child(odd){grid-column:1/-1}"), "odd last button spans the full row");
  assert.ok(panel.includes(".draft-card-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr))"));
});

test("subject filter fields are equal boxes with no empty space", () => {
  assert.ok(panel.includes('class:"bar subject-filter"'));
  assert.ok(panel.includes(".subject-filter{grid-template-columns:minmax(0,.8fr) minmax(0,1fr) minmax(0,1fr)"));
  assert.ok(panel.includes(".subject-filter{grid-template-columns:repeat(2,minmax(0,1fr))}"), "status and department equal on mobile");
  assert.ok(panel.includes(".subject-filter>.btn{grid-column:1/-1;order:3}"));
});

test("radar department tabs are uniform boxes with aligned counts", () => {
  assert.ok(panel.includes('tabs=h("div",{class:"radar-tabs"})'));
  assert.ok(panel.includes(".radar-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))"));
  assert.ok(panel.includes(".radar-tabs{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}"), "mobile radar tabs two equal columns");
  assert.ok(panel.includes('class:"btn radar-tab-box "'));
  assert.ok(panel.includes('h("span",{class:"radar-tab-name"},[d.title])'));
  assert.ok(panel.includes('h("span",{class:"radar-tab-count"},[fa(n)])'));
});


test("AI provider status chips wrap by word and never compress into vertical letters", () => {
  assert.ok(panel.includes(".ai-alert-icons{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,148px),1fr))"));
  assert.ok(panel.includes(".ai-alert-icon{display:flex;flex:0 1 auto"));
  assert.ok(panel.includes("white-space:normal;word-break:normal;overflow-wrap:normal"));
  assert.ok(panel.includes(".ai-alert-icons .ai-alert-popover{grid-column:1/-1"));
});
