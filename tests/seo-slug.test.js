import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isDraftSlug, meaningfulSlug } from "../src/slug.js";

test("draft slugs detected, meaningful slug from Persian title", () => {
  assert.equal(isDraftSlug("draft-74457600-6dad"), true);
  assert.equal(isDraftSlug("editorial-draft-rights-03"), true);
  assert.equal(isDraftSlug("journalists-organization-draft-law"), false);
  const s = meaningfulSlug("حقوق مسافر در وب‌سایت ایرلاین‌ها");
  assert.match(s, /^[a-z0-9-]+$/);
  assert.ok(s.length >= 8 && !isDraftSlug(s));
});
test("migration renames 48 slugs with redirects and syncs seo_title", () => {
  const sql = readFileSync(new URL("../migrations/0118_seo_slug_redirects.sql", import.meta.url), "utf8");
  assert.equal((sql.match(/INSERT OR REPLACE INTO slug_redirects/g) || []).length, 48);
  assert.equal((sql.match(/UPDATE articles SET slug=/g) || []).length, 48);
  assert.match(sql, /seo_title=title/);
  assert.doesNotMatch(sql, /SET slug='(editorial-)?draft-/);
});
test("worker sitemap and redirects, home og:type and related", () => {
  const w = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
  assert.match(w, /slug_redirects WHERE old_slug/);
  assert.match(w, /\/about/); assert.match(w, /\/chapter-three/); assert.match(w, /\/popular/);
  const h = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
  assert.match(h, /og:type/); assert.match(h, /NewsArticle/); assert.match(h, /مطالب مرتبط/);
  assert.match(h, /dateModified/); assert.doesNotMatch(h, /fonts\.googleapis/);
});
