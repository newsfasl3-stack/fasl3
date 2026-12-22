import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const migration = readFileSync(
  new URL("../migrations/0057_instagram_publication_state.sql", import.meta.url),
  "utf8"
);

test("instagram seed migration stores the verified 18 published / 23 remaining state", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(migration);
  db.exec(migration); // idempotent: re-running must not duplicate or reset
  const counts = Object.fromEntries(
    db.prepare("SELECT status, COUNT(*) AS n FROM instagram_publications GROUP BY status")
      .all().map((r) => [r.status, r.n])
  );
  assert.equal(counts.published, 18);
  assert.equal(counts.pending, 23);
  const withMedia = db.prepare(
    "SELECT COUNT(*) AS n FROM instagram_publications WHERE status='published' AND media_id IS NOT NULL"
  ).get().n;
  assert.equal(withMedia, 18);
  const account = db.prepare("SELECT * FROM instagram_account_state WHERE id=1").get();
  assert.equal(account.username, "faslsevom");
  assert.equal(account.status, "restricted");
  assert.equal(account.restricted_since, "2026-12-12");
  assert.equal(account.last_attempt_slug, "editorial-draft-education-07");
  const next = db.prepare(
    "SELECT slug FROM instagram_publications WHERE status='pending' ORDER BY sort_order LIMIT 1"
  ).get();
  assert.equal(next.slug, "editorial-draft-education-07");
  db.close();
});

test("instagram state API is editorial-managers-only, writes also via the sync token", () => {
  assert.ok(index.includes('path === "/api/instagram/state"'));
  assert.ok(index.includes('req.headers.get("X-Instagram-Sync-Token")'));
  assert.ok(index.includes("env.INSTAGRAM_SYNC_TOKEN"));
  // وضعیت اینستاگرام فقط مدیران تحریریه؛ خواندن برای هر کاربر پنل نیست.
  assert.ok(index.includes("if (!isEditorialManager(reader) && !(reader.panelAccess || []).includes(\"instagram\"))"));
  assert.ok(index.includes("وضعیت اینستاگرام فقط در اختیار مدیران تحریریه است"));
  assert.ok(index.includes("if (!syncAuthorized && !isEditorialManager(writer))"));
  assert.ok(index.includes("ON CONFLICT(slug) DO UPDATE"));
  // no token value is ever stored in code or returned
  assert.ok(!/INSTAGRAM_SYNC_TOKEN\s*=\s*["']/.test(index));
});

test("instagram page lives under communications with icon, counts and honest freshness", () => {
  assert.ok(panel.includes('"telegram","instagram","chat"'));
  assert.ok(panel.includes('["instagram","اینستاگرام"]'));
  assert.ok(/\binstagram:'</.test(panel), "missing instagram nav icon");
  assert.ok(panel.includes('S.tab==="instagram")instagramView(main)'));
  const view = panel.slice(panel.indexOf("function instagramView"), panel.indexOf("function factCheckView"));
  assert.ok(view.includes('api("/api/instagram/state")'));
  assert.ok(view.includes("خبر منتشرشده در اینستاگرام"));
  assert.ok(view.includes("خبر باقی‌مانده در صف"));
  assert.ok(view.includes("محدودشده"));
  assert.ok(view.includes("آخرین به‌روزرسانی این داده‌ها"));
  assert.ok(view.includes("داده زنده اینستاگرام نیست"));
  assert.ok(view.includes("صف انتشار باقی‌مانده"));
});
