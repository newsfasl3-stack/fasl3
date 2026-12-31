import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");

test("radar scoring uses one larger AI batch per scheduled cycle", () => {
  assert.match(source, /task:"radar"/);
  assert.match(source, /RADAR_NEWEST_FIRST\+" LIMIT 20"/);
  assert.match(source, /for\(let batch=0;batch<1;batch\+\+\)/);
  assert.match(source, /offset\+=16/);
});
