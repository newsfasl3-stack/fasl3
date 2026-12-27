import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");

test("hourly cleanup also expires triaged story ideas older than 48 hours", () => {
  assert.ok(worker.includes("staleIdeaWhere"));
  assert.ok(worker.includes("si.status IN ('new','reviewing')"));
  assert.ok(worker.includes("si.created_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-48 hours')"));
  assert.ok(worker.includes("DELETE FROM story_ideas WHERE id IN (SELECT si.id FROM story_ideas si WHERE "));
  assert.ok(worker.includes("story_idea_auto_deleted"));
});

test("48-hour story idea cleanup never touches articles, active workflows or open assignments", () => {
  assert.ok(worker.includes("NOT EXISTS (SELECT 1 FROM articles a WHERE a.story_idea_id=si.id)"));
  assert.ok(worker.includes("w.status NOT IN ('cancelled','completed','failed')"));
  assert.ok(worker.includes("asn.status IN ('assigned','accepted','in_progress','submitted','revision_requested')"));
  assert.ok(worker.includes("q.status IN ('approved','published')"));
});
