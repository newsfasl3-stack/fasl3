import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const api = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

test("manual news editor exposes an optional kicker field and round-trips it", () => {
  assert.match(panel, /kicker=inp\("text","روتیتر \(اختیاری\)"\)/);
  assert.match(panel, /field\("روتیتر",kicker\)/);
  assert.match(panel, /kicker:kicker\.value/);
  assert.match(panel, /kicker\.value=a\.kicker\|\|""/);
});

test("manual article API stores and updates the kicker in the existing column", () => {
  assert.match(api, /references_text,kicker,title,slug,lead,body/);
  assert.match(api, /kicker=text\(b\.kicker,240\)/);
  assert.match(api, /UPDATE articles SET kicker=\?,title=\?/);
  assert.match(api, /\["kicker",kicker\|\|null,old\.kicker\|\|null\]/);
});
