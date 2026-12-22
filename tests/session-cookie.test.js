import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sessionTokenOf, sessionCookieHeader, clearSessionCookieHeader } from "../src/session.js";

const token = "aaa.bbb.ccc";
const req = (headers = {}, method = "GET") =>
  new Request("https://faslesevom.ir/api/tickets/me", { method, headers });

test("نشست کوکی در زبانه تازه شناخته می‌شود و Bearer مقدم است", () => {
  assert.equal(sessionTokenOf(req({ Cookie: "x=1; fasl3_session=" + token })), token);
  assert.equal(sessionTokenOf(req({
    Cookie: "fasl3_session=" + token, Authorization: "Bearer ddd.eee.fff"
  })), "ddd.eee.fff");
  assert.equal(sessionTokenOf(req()), "");
  assert.equal(sessionTokenOf(req({ Cookie: "fasl3_session=bad" })), "");
});

test("درخواست تغییردهنده با کوکی فقط از مبدأ خود سایت پذیرفته می‌شود", () => {
  assert.equal(sessionTokenOf(req(
    { Cookie: "fasl3_session=" + token, Origin: "https://faslesevom.ir" }, "POST")), token);
  assert.equal(sessionTokenOf(req(
    { Cookie: "fasl3_session=" + token, Origin: "https://evil.example" }, "POST")), "");
  assert.equal(sessionTokenOf(req({ Cookie: "fasl3_session=" + token }, "POST")), "");
});

test("کوکی نشست امن و خروج آن را پاک می‌کند", () => {
  const h = sessionCookieHeader(token);
  assert.match(h, /HttpOnly/); assert.match(h, /Secure/);
  assert.match(h, /SameSite=Lax/); assert.match(h, /Max-Age=28800/);
  assert.match(clearSessionCookieHeader(), /Max-Age=0/);
});

test("تیکتینگ و پیشخوان و مالی بدون توکن زبانه هم نشست را می‌پرسند", () => {
  for (const f of ["tickets.js", "member-panel.js", "finance-panel.js"]) {
    const s = readFileSync(new URL("../src/" + f, import.meta.url), "utf8");
    assert.ok(!s.includes("نشست ورود پیدا نشد"), f);
    assert.ok(s.includes('credentials:"same-origin"'), f);
    assert.ok(!s.includes('{headers:{Authorization:"Bearer "+token}}'), f);
  }
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.ok(index.includes("sessionTokenOf(req)"));
  assert.ok(index.includes('"/api/auth/logout"'));
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.ok(panel.includes('api("/api/auth/me")'));
  assert.ok(panel.includes("/api/auth/logout"));
});
