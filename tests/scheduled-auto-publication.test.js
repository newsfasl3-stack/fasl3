import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
const main=readFileSync(new URL("../src/main.js",import.meta.url),"utf8");
const index=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");

test("scheduled cron may monitor workflows but cannot publish articles",()=>{
  assert.ok(main.includes('controller.cron === "*/15 * * * *"'));
  assert.ok(main.includes("runSmartPublicationMonitor(env)"));
  assert.ok(main.includes("runScheduledArticlePublication(env)"));
  const runner=index.slice(index.indexOf("export async function runScheduledArticlePublication"),index.indexOf("export default {"));
  assert.ok(runner.includes("disabled: true"));
  assert.ok(!runner.includes("UPDATE articles SET status='published'"));
  assert.ok(!runner.includes("sendPublishedArticleToTelegram"));
});

test("scheduled workflow preferences cannot grant autonomous publication permission",()=>{
  assert.ok(panel.includes("انتشار زمان‌بندی‌شده و خودکار غیرفعال است"));
  assert.ok(!panel.includes("زمان هدف انتشار"));
  assert.ok(index.includes('b.explicit_publish!==true'));
  assert.ok(index.includes("انتشار فقط از مسیر نهایی صفحه ویرایش"));
});
