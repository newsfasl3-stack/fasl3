import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0035_public_news_24h_retention.sql", import.meta.url), "utf8");
const freshness = "published_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-24 hours')";

test("all public homepage, article, and department queries enforce the 24-hour window", () => {
  assert.ok(home.split(freshness).length - 1 >= 7, "expected freshness filters for homepage, popular list, featured slider, article page, related slider, and desk archive");
});

test("public feeds, sitemap, share redirects, and analytics ignore expired news", () => {
  assert.ok(worker.split(freshness).length - 1 >= 4, "expected freshness filters for page views, sitemap, RSS, and short links");
});

test("expired published articles are archived without deleting editorial history", () => {
  assert.match(worker, /UPDATE articles SET status='archived'/);
  assert.match(worker, /article_auto_archived/);
  assert.match(migration, /UPDATE articles[\s\S]*SET status='archived'/);
  assert.match(migration, /idx_articles_publication_freshness/);
  assert.doesNotMatch(worker + migration, /DELETE\s+FROM\s+articles/i);
});
