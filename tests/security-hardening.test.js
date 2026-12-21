import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { httpsRedirect, withSecurityHeaders, timingSafeEqualStr } from "../src/security.js";

test("HTTP دامنه اصلی و www به HTTPS دامنه اصلی ریدایرکت می‌شود", () => {
  for (const url of ["http://faslesevom.ir/news/x?a=1", "http://www.faslesevom.ir/panel"]) {
    const res = httpsRedirect(new Request(url));
    assert.equal(res.status, 301);
    assert.ok(res.headers.get("location").startsWith("https://faslesevom.ir/"));
  }
});

test("HTTPS ریدایرکت نمی‌شود و cf-visitor حلقه نمی‌سازد", () => {
  assert.equal(httpsRedirect(new Request("https://faslesevom.ir/")), null);
  assert.equal(httpsRedirect(new Request("https://www.faslesevom.ir/")), null);
  assert.equal(httpsRedirect(new Request("http://faslesevom.ir/", { headers: { "cf-visitor": '{"scheme":"https"}' } })).status, 301);
});

test("هدرهای امنیتی روی صفحه عمومی می‌نشیند و CSP پنل دست نمی‌خورد", () => {
  const req = new Request("https://faslesevom.ir/");
  const res = withSecurityHeaders(new Response("<html></html>", { headers: { "content-type": "text/html; charset=utf-8" } }), req);
  assert.match(res.headers.get("strict-transport-security"), /max-age=31536000/);
  assert.match(res.headers.get("content-security-policy"), /frame-ancestors 'self'/);
  assert.equal(res.headers.get("x-frame-options"), "SAMEORIGIN");
  assert.match(res.headers.get("permissions-policy"), /camera=\(\)/);
  const panel = withSecurityHeaders(new Response("x", { headers: { "content-type": "text/html", "content-security-policy": "default-src 'none'", "x-frame-options": "DENY" } }), req);
  assert.equal(panel.headers.get("content-security-policy"), "default-src 'none'");
  assert.equal(panel.headers.get("x-frame-options"), "DENY");
});

test("مقایسه زمان‌ثابت سرّ درست و نادرست را تشخیص می‌دهد", async () => {
  assert.equal(await timingSafeEqualStr("secret-value", "secret-value"), true);
  assert.equal(await timingSafeEqualStr("secret-value", "secret-valuf"), false);
  assert.equal(await timingSafeEqualStr("", "x"), false);
});

test("دامنه قدیمی و workers.dev در پیکربندی نیستند و PBKDF2 ششصد هزار دور است", () => {
  const wrangler = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");
  assert.doesNotMatch(wrangler, /dlf\.ir/);
  assert.match(wrangler, /workers_dev = false/);
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /iterations: 600000/);
  assert.doesNotMatch(index, /dlf\.ir/);
});


test("CORS allowlist rejects the retired domain and preflight is not cached", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /const allowed = new Set\(\["https:\/\/faslesevom\.ir", "https:\/\/www\.faslesevom\.ir"\]\)/);
  assert.match(index, /"cache-control": "no-store"/);
  assert.match(index, /"pragma": "no-cache"/);
  assert.doesNotMatch(index, /https:\/\/dlf\.ir/);
});
