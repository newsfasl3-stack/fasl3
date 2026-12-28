import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { smallThumbImageUrl, thumbImageUrl } from "../src/home.js";
import { wikimediaThumbUrl } from "../src/image-proxy.js";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");

test("small thumbs use 320px wikimedia variant, covers use thumbs", () => {
  assert.equal(smallThumbImageUrl("/cover-x.jpg"), "/thumbs/cover-x.jpg");
  assert.match(smallThumbImageUrl("https://upload.wikimedia.org/wikipedia/commons/a/ab/X.jpg"), /\?w=320&v=3$/);
  assert.equal(thumbImageUrl("/cover-x.jpg"), "/thumbs/cover-x.jpg");
  assert.match(wikimediaThumbUrl("https://upload.wikimedia.org/wikipedia/commons/a/ab/X.jpg", 320), /320px-X\.jpg$/);
});

test("cards do not offer full 1280 cover to phones", () => {
  assert.doesNotMatch(home, /coverSrcset\(a\.image_url\)\} sizes="\(max-width: 600px\)/);
  assert.match(home, /sizes="\(max-width: 700px\) 50vw, 1200px"/);
});

test("public pages edge-cache longer and panel shell revalidates with ETag", () => {
  // مرورگر هر بار اعتبارسنجی می‌کند (max-age=0) و فقط لبه کش می‌شود؛
  // بالا بردن max-age یعنی خبر تازه تا ساعت‌ها روی گوشی نمی‌نشیند.
  assert.match(worker, /public, max-age=0, s-maxage=\$\{sMaxAge\}, stale-while-revalidate=\$\{swr\}, stale-if-error=86400/);
  assert.match(worker, /panelShellResponse\(request, PANEL_HTML\)/);
  assert.match(worker, /private, max-age=0, must-revalidate/);
  assert.match(worker, /status: 304/);
});

test("list pages do not pull full article body", () => {
  assert.doesNotMatch(home, /a\.lead,a\.body,a\.image_url/);
});
