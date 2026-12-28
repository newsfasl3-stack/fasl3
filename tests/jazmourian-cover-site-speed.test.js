import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync, readdirSync, existsSync } from "node:fs";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const headers = readFileSync(new URL("../public/_headers", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0235_jazmourian_cover_and_speed_indexes.sql", import.meta.url), "utf8");

test("Jazmourian cover is a light static file, locked in migration", () => {
  const size = statSync(new URL("../public/cover-jazmourian.jpg", import.meta.url)).size;
  assert.ok(size > 50000 && size < 180000, `cover size ${size}`);
  assert.match(migration, /cover-jazmourian\.jpg/);
  assert.match(migration, /image_manual = 1/);
  assert.match(migration, /mshklat-jazmvryan/);
});

test("media and share images use edge cache", () => {
  assert.match(worker, /edgeCached\(request, ctx, async \(\) => \{/);
  assert.match(worker, /edgeCached\(request, ctx, \(\) => handleShareImage/);
  assert.match(worker, /caches\.default/);
});

test("public pages short edge cache, search bypasses", () => {
  assert.match(worker, /s-maxage=\$\{sMaxAge\}, stale-while-revalidate=\$\{swr\}/);
  assert.match(worker, /searchParams\.has\("q"\)/);
  assert.match(worker, /publicPageCached\(request, ctx, \(\) => renderHome/);
  assert.match(worker, /renderArticle\(request, env, slug, "news", ctx\)/);
});

test("article view write does not block rendering and slugs are cached", () => {
  assert.match(home, /ctx\.waitUntil\(writeView\)/);
  assert.match(home, /publishedSlugsCache/);
  assert.doesNotMatch(home, /let publishedSlugs = \[\];/);
});

test("static covers and fonts carry cache headers", () => {
  assert.match(headers, /\/\*\.jpg[\s\S]*s-maxage=604800/);
  assert.match(headers, /\/fonts\/\*[\s\S]*max-age=604800/);
});

test("cards use 640px thumbs with srcset, slider capped at 8", async () => {
  const { thumbImageUrl, coverSrcset } = await import("../src/home.js");
  assert.equal(thumbImageUrl("https://faslesevom.ir/cover-jazmourian.jpg"), "/thumbs/cover-jazmourian.jpg");
  assert.equal(thumbImageUrl("/media/articles/x/y.webp"), "/media/articles/x/y-640.jpg");
  assert.match(coverSrcset("/cover-jazmourian.jpg"), /640w/);
  const homeSrc = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
  assert.match(homeSrc, /items\.slice\(0, 8\)/);
  assert.match(homeSrc, /decoding="async"/);
  const thumbSize = statSync(new URL("../public/thumbs/cover-jazmourian.jpg", import.meta.url)).size;
  assert.ok(thumbSize < 80000, `thumb ${thumbSize}`);
});

test("every static cover has a light thumb and missing thumb falls back to cover", () => {
  const covers = readdirSync(new URL("../public/", import.meta.url)).filter((f) => /^cover-[a-z0-9-]+\.jpg$/.test(f));
  assert.ok(covers.length > 50);
  for (const cover of covers) {
    const thumb = new URL("../public/thumbs/" + cover, import.meta.url);
    assert.ok(existsSync(thumb), `missing thumb ${cover}`);
    assert.ok(statSync(thumb).size < 120000, `heavy thumb ${cover}`);
  }
  assert.match(worker, /thumbMatch/);
  assert.match(worker, /status: 302/);
});
