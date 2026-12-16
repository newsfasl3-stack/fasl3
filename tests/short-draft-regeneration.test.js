import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  countEffectiveDraftFailures,
  isShortDraftError,
  shortDraftRetryDue,
} from "../src/drafts.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

const now = Date.parse("2026-12-13T19:30:00.000Z");
const row = (minutesAgo) => ({
  details_json: JSON.stringify({ error: "خروجی خبر کمتر از حداقل ۲۵۰ واژه است و برای بازتولید متوقف شد." }),
  created_at: new Date(now - minutesAgo * 60 * 1000).toISOString(),
});

test("short draft is recognised and only counts inside a 24-hour window", () => {
  assert.equal(isShortDraftError("خروجی خبر کمتر از حداقل ۲۵۰ واژه است"), true);
  assert.equal(isShortDraftError("Gemini پاسخ 503 داد"), false);
  assert.equal(countEffectiveDraftFailures([row(60), row(120), row(180)], now), 3);
  assert.equal(countEffectiveDraftFailures([row(60), row(25 * 60)], now), 1);
});

test("short draft automatic regeneration waits through backoff", () => {
  assert.equal(shortDraftRetryDue([], now), true);
  assert.equal(shortDraftRetryDue([row(5)], now), false);
  assert.equal(shortDraftRetryDue([row(16)], now), true);
  assert.equal(shortDraftRetryDue([row(30), row(20)], now), false);
  assert.equal(shortDraftRetryDue([row(90), row(70)], now), true);
});

test("generation expands a short draft in a bounded loop before failing", () => {
  assert.match(drafts, /for \(let expansion = 0; expansion < 2; expansion\+\+\)/);
  assert.match(drafts, /formatSpec\.targetWords/);
  assert.match(drafts, /هیچ واقعیت، عدد، نقل‌قول، تاریخ یا استناد قانونی تازه نساز/);
  assert.match(drafts, /error\.code = "SHORT_DRAFT"/);
  assert.match(drafts, /countPublicationWords\(draftBodyToHtml\(body\)\) < formatSpec\.minWords/);
});

test("stopped workflow retry resets failed and non-policy blocked, never policy-blocked", () => {
  assert.match(drafts, /\["selected","in_progress","failed","blocked","image_blocked"\]\.includes\(w\.status\)/);
  assert.match(drafts, /NON_RESUMABLE_STOP_CODES\.includes\(w\.stop_code\)/);
  assert.match(drafts, /EDITORIAL_POLICY_BLOCKED/);
});

test("stopped card button regenerates the same subject instead of looping", () => {
  assert.match(panel, /بازتولید خبر/);
  assert.match(panel, /api\("\/api\/drafts\/run","POST",\{radar_item_id:w\.radar_item_id,workflow_id:w\.id,retry_of:true\}\)/);
  assert.match(panel, /در حال بازتولید خبر…/);
  assert.match(panel, /workflow-card-title/);
  assert.match(panel, /openPage\("articles","edit",w\.article_id\)/);
});
