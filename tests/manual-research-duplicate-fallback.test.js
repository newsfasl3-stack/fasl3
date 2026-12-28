import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");

test("manual research with only previously linked or dismissed results falls back to a needs-source draft", () => {
  const block = drafts.match(/if \(!primary\) \{([\s\S]*?)\n  \}/);
  assert.ok(block, "the no-primary result branch must exist");
  assert.match(block[1], /needsSource:\s*true/);
  assert.match(block[1], /ideaTitle:\s*title/);
  assert.match(block[1], /ideaSummary:\s*summary/);
  assert.match(block[1], /deskId:\s*idea\.desk_id/);
  assert.match(block[1], /نیازمند منبع/);
});

test("duplicate research results are never detached from their existing story or revived from dismissal", () => {
  const block = drafts.match(/if \(!primary\) \{([\s\S]*?)\n  \}/);
  assert.ok(block);
  assert.doesNotMatch(block[1], /UPDATE radar_items/);
  assert.match(drafts, /candidate\.story_idea_id && candidate\.story_idea_id !== storyIdeaId/);
  assert.match(drafts, /candidate\.status === "dismissed"/);
});
