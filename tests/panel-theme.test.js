import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("editorial panel uses the Fasl3 navy-gold palette and Vazirmatn", () => {
  assert.match(panel, /font-family:Vazirmatn/);
  assert.match(panel, /--accent:#013765/);
  assert.match(panel, /--accent-soft:#f5d98b/);
  assert.match(panel, /font:14px\/1\.85 "Vazirmatn"/);
  assert.doesNotMatch(panel, /--surface2:#8ecdde/);
});
