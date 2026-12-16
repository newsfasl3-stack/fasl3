import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0119_telegram_authorized_users.sql", import.meta.url), "utf8");

test("bot is private: default deny allowlist", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS telegram_authorized_users/);
  assert.match(migration, /INSERT OR IGNORE INTO telegram_authorized_users[\s\S]*telegram_item_responses/);
  assert.match(radar, /export async function tgIsAuthorizedUser/);
  assert.match(radar, /TELEGRAM_ALLOWED_USER_IDS/);
  assert.match(radar, /telegram_authorized_users WHERE telegram_user_id=\? AND is_active=1/);
  assert.match(radar, /unauthorized_ignored/);
});

test("unknown users get no editorial data and bot leaves stranger groups", () => {
  assert.match(radar, /leaveChat/);
  assert.match(radar, /اجازه دسترسی به ربات تحریریه را ندارید/);
  assert.match(radar, /شناسه عددی تلگرام شما/);
  const gate = radar.indexOf("دروازه دسترسی");
  const menu = radar.indexOf('cmd==="/start"', gate);
  assert.ok(gate > 0 && menu > gate, "gate runs before any command handling");
});

test("panel manages authorized bot users", () => {
  assert.match(radar, /\/api\/radar\/telegram-authorized-users/);
  assert.match(panel, /کاربران مجاز ربات/);
  assert.match(panel, /telegram-authorized-users/);
  // کارت کاربران مجاز اولین کارت صفحه تلگرام است تا بدون اسکرول دیده شود
  const view = panel.indexOf("function telegramView");
  const auth = panel.indexOf("کاربران مجاز ربات", view);
  const backfill = panel.indexOf("ارسال خبرهای منتشرشده ارسال‌نشده", view);
  assert.ok(auth > view && auth < backfill, "authorized users card is first on telegram page");
});

test("register authorized user insert has matching columns and values (500 regression)", () => {
  assert.ok(radar.includes("VALUES (?,?,?,1,?,?)"), "6 columns, 6 values");
  assert.ok(!radar.includes("VALUES (?,?,?,?,1,?,?)"), "old 7-values-for-6-columns bug gone");
  assert.ok(radar.includes("ثبت کاربر مجاز ربات انجام نشد"), "friendly Persian error");
});
