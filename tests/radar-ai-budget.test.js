import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");

test("radar scoring uses one larger AI batch per scheduled cycle", () => {
  assert.match(source, /task="radar"/);
  assert.match(source, /task:"translation"/);
  assert.match(source, /RADAR_NEWEST_FIRST\+" LIMIT 30"/);
  assert.match(source, /const result=await scoreRadarBatch\(env,options\)/);
  assert.match(source, /batches:result.candidates\?1:0/);
  assert.match(source, /offset\+=8/);
});
