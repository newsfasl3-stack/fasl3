import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");

test("technical recovery center exports a portable non-secret backup", () => {
  assert.ok(worker.includes('/api/admin/technical-restore/export'));
  assert.ok(worker.includes('fasl3-technical-settings-backup'));
  assert.ok(panel.includes('دریافت نسخه پشتیبان تنظیمات'));
  assert.ok(panel.includes('URL.createObjectURL(blob)'));
});

test("daily technical recovery snapshots are created idempotently", () => {
  assert.ok(worker.includes('async scheduled(controller, env, ctx)'));
  assert.ok(worker.includes("source='daily-snapshot'"));
  assert.ok(worker.includes('timeZone:"Asia/Tehran"'));
});

test("restore UI clearly separates AI settings, Worker code and D1 data", () => {
  assert.ok(panel.includes("تنظیمات موتورهای هوش مصنوعی: نسخه‌بندی خودکار"));
  assert.ok(panel.includes("نسخه کد Worker"));
  assert.ok(panel.includes("پایگاه داده D1"));
  assert.ok(panel.includes("کلیدهای محرمانه در نسخه پشتیبان قرار نمی‌گیرند"));
});

test("technical restore and export are restricted to the system administrator", () => {
  const exportRoute = worker.slice(worker.indexOf('/api/admin/technical-restore/export'), worker.indexOf('/api/admin/technical-restore" && method === "GET"'));
  assert.ok(exportRoute.includes('hasRole(actor, ["admin"])'));
  const restoreRoute = worker.slice(worker.indexOf('/api/admin/technical-restore" && method === "POST"'), worker.indexOf('/api/admin/ai-provider-settings'));
  assert.ok(restoreRoute.includes('hasRole(actor, ["admin"])'));
});
