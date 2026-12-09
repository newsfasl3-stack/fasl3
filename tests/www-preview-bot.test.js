import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

const env = { DB: { prepare: () => { throw new Error("DB should not be called for robots.txt"); } }, AUTH_SECRET: "x".repeat(40) };
const ctx = { waitUntil: () => {} };

test("ربات پیش‌نمایش روی www به‌جای ۳۰۱ صفحه با OG می‌گیرد", async () => {
  const req = new Request("https://www.faslesevom.ir/robots.txt", { headers: { "user-agent": "WhatsApp/2.0" } });
  const res = await worker.fetch(req, env, ctx);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("location"), null);
});

test("مرورگر عادی روی www همان ۳۰۱ به دامنه اصلی را می‌گیرد", async () => {
  const req = new Request("https://www.faslesevom.ir/robots.txt", { headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15" } });
  const res = await worker.fetch(req, env, ctx);
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("location"), "https://faslesevom.ir/robots.txt");
});

test("ربات تلگرام روی www.dlf هم تغییرمسیر نمی‌گیرد", async () => {
  const req = new Request("https://www.dlf.ir/robots.txt", { headers: { "user-agent": "TelegramBot (like TwitterBot)" } });
  const res = await worker.fetch(req, env, ctx);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("location"), null);
});
