import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const migration = fs.readFileSync(new URL("../migrations/0018_editorial_review_queue.sql", import.meta.url), "utf8");
const drafts = fs.readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const aiProvider = fs.readFileSync(new URL("../src/ai-provider.js", import.meta.url), "utf8");
const allowed = new Set([...migration.match(/status TEXT NOT NULL CHECK \(status IN \(([^)]*)\)/)[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]));

const srcFiles = fs.readdirSync(new URL("../src/", import.meta.url)).filter((f) => f.endsWith(".js"));
function queueWrites() {
  const found = [];
  for (const file of srcFiles) {
    const text = fs.readFileSync(new URL("../src/" + file, import.meta.url), "utf8");
    for (const line of text.split("\n")) {
      if (!/(INSERT INTO|UPDATE) editorial_review_queue/.test(line)) continue;
      for (const m of line.matchAll(/status\s*=\s*'([a-z_]+)'/g)) found.push({ file, status: m[1] });
      const insert = line.match(/INSERT INTO editorial_review_queue \([^)]*\) VALUES \(([^)]*)\)/);
      if (insert) for (const m of insert[1].matchAll(/'([a-z_]+)'/g)) found.push({ file, status: m[1] });
    }
  }
  return found;
}

test("the CHECK constraint on the review queue is read from the real migration", () => {
  assert.ok(allowed.has("awaiting_fact_check") && allowed.has("manager_review"));
  assert.ok(!allowed.has("image_blocked"));
});

test("no source file writes a literal review-queue status the table would reject", () => {
  const writes = queueWrites();
  assert.ok(writes.length >= 8);
  const rejected = writes.filter((w) => !allowed.has(w.status) && !["standard", "manager_review", "blocked"].includes(w.status));
  assert.deepEqual(rejected, []);
});

test("an image-blocked draft keeps an allowed queue status and the stop state stays on the workflow", () => {
  assert.ok(drafts.includes("status='image_blocked',current_step='کنترل تصویر'"));
  assert.ok(drafts.includes("VALUES (?,?,?,?, 'awaiting_fact_check',?)"));
  assert.ok(!/editorial_review_queue[^"]*'image_blocked'/.test(drafts));
});

test("claim verification is skipped until the article has an attached image", () => {
  assert.ok(drafts.includes("AND TRIM(COALESCE(a.image_url,''))<>''"));
});

test("transient Gemini errors are retried once", () => {
  assert.ok(aiProvider.includes("[500, 502, 503, 504].includes(response.status)"), "Gemini 5xx retried once, 429 never");
  assert.ok(!aiProvider.includes("[429, 500, 502, 503, 504]"), "no paid-route retry on 429/5xx");
  assert.ok(aiProvider.includes("response = await request()"));
});
