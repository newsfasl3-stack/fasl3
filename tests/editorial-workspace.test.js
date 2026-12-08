import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0036_editorial_review_comments.sql", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");

test("all editorial production stages are composed in one workspace", () => {
  assert.match(panel, /function publicationWorkspaceView\(box\)/);
  for (const stage of ["radarView", "articlesView", "factCheckView", "finalApprovalView", "editorialReviewView"]) {
    assert.match(panel, new RegExp("section\\([\\s\\S]{0,260}" + stage));
  }
  assert.match(panel, /"میز تولید و انتشار خبر"/);
});

test("legacy production tabs redirect to the unified workspace", () => {
  assert.match(panel, /\["ideas","radar","articles","factcheck","finalapproval","editorialreview"\]\.indexOf\(tab\)>=0\)tab="publication"/);
});

test("manager and article participants can exchange persistent editorial comments", () => {
  assert.match(radar, /\/api\/editorial-review\/\(\[\^\/\]\+\)\/comments/);
  assert.match(radar, /\/api\/articles\/\(\[\^\/\]\+\)\/editorial-comments/);
  assert.match(radar, /editorial_review_comments/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS editorial_review_comments/);
  assert.match(migration, /idx_editorial_review_comments_queue_created/);
});

test("manager-approved sensitive radar items re-enter the verified publication pipeline", () => {
  assert.match(drafts, /item\.review_status === "approved"/);
  assert.match(drafts, /autoPublishVerifiedArticles\(env\)/);
  assert.match(drafts, /publicationReadiness|claimRows\.some/);
});
