import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const member = readFileSync(new URL("../src/member-panel.js", import.meta.url), "utf8");
const finance = readFileSync(new URL("../src/finance-panel.js", import.meta.url), "utf8");

test("back buttons are large and easy to tap on mobile across panel pages", () => {
  assert.ok(panel.includes(".editorial-subpage-back,.editor-back-button,.back-button{"));
  assert.ok(panel.includes("min-height:56px;min-width:180px;padding:14px 30px"));
  assert.ok(panel.includes("@media(max-width:650px){.editorial-subpage-back,.editor-back-button,.back-button{width:100%;min-height:58px"));
  assert.ok((panel.match(/btn ghost back-button/g) || []).length >= 6);
  for (const src of [member, finance]) {
    assert.ok(src.includes(".subpage-back{display:inline-flex"));
    assert.ok(src.includes("min-height:56px;min-width:180px;padding:14px 30px"));
    assert.ok(src.includes("@media(max-width:650px){.subpage-back{width:100%;min-height:58px}}"));
  }
});
