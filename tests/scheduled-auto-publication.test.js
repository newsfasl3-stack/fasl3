import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
const main=readFileSync(new URL("../src/main.js",import.meta.url),"utf8");
const index=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");

test("scheduled cron sends eligible workflows through the shared publication gate",()=>{
  assert.ok(main.includes('controller.cron === "*/15 * * * *"'));
  assert.ok(main.includes("runSmartPublicationMonitor(env)"));
  assert.ok(main.includes("runScheduledArticlePublication(env)"));
  const runner=index.slice(index.indexOf("export async function runScheduledArticlePublication"),index.indexOf("export default {"));
  assert.ok(runner.includes("publishAutomaticArticle(env"));
  assert.ok(runner.includes("json_extract(w.input_json,'$.auto_publish')=1"));
  assert.ok(!runner.includes("UPDATE articles SET status='published'"));
});

test("automatic and scheduled permission are explicitly recorded",()=>{
  assert.ok(panel.includes("اجازه انتشار خودکار پس از عبور از کنترل نهایی"));
  assert.ok(panel.includes("scheduled_publish_at"));
  assert.ok(index.includes('b.explicit_publish!==true'));
  assert.ok(index.includes("publishAutomaticArticle"));
});
