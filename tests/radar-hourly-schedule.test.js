import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const wrangler = fs.readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");
const main = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const worker = fs.readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");

test("radar is scheduled hourly, while automatic drafting remains three-hourly", () => {
  assert.match(wrangler, /crons = \["0 \* \* \* \*", "0 \*\/3 \* \* \*", "\*\/15 \* \* \* \*", "\* \* \* \* \*"\]/);
  assert.match(main, /controller\.cron === "0 \* \* \* \*"/);
  assert.match(main, /runScheduledEditorialCycle\(controller, env, \{ radar: true, drafts: false \}\)/);
  assert.match(main, /Hourly image plan failed/);
  assert.match(main, /runScheduledEditorialCycle\(controller, env, \{ radar: false, drafts: true \}\)/);
  assert.match(worker, /shouldRunRadar = options\.radar !== false/);
  assert.match(worker, /shouldRunDrafts = options\.drafts !== false/);
});
