import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  proxiedImageUrl,
  decodeProxyTarget,
  isAllowedImageHost,
  wikimediaThumbUrl,
  handleImageProxy,
  FALLBACK_IMAGE_PATH
} from "../src/image-proxy.js";
import { renderHome } from "../src/home.js";

const WIKI = "https://upload.wikimedia.org/wikipedia/commons/8/8e/Baharestan_Parliament_Building_of_Iran.jpg";

test("نشانی بیرونی ویکی‌مدیا هنگام رندر به پروکسی هم‌دامنه برمی‌گردد", () => {
  const proxied = proxiedImageUrl(WIKI);
  assert.match(proxied, /^\/img\/[A-Za-z0-9_-]+$/);
  assert.equal(decodeProxyTarget(proxied.slice("/img/".length)), WIKI);
});

test("نشانی هم‌دامنه و نسبی همان می‌ماند و نامعتبر به تصویر عمومی می‌رسد", () => {
  assert.equal(proxiedImageUrl("https://faslesevom.ir/media/articles/x/y.jpg"), "/media/articles/x/y.jpg");
  assert.equal(proxiedImageUrl("/og-image.jpg"), "/og-image.jpg");
  assert.equal(proxiedImageUrl(""), "");
  assert.equal(proxiedImageUrl("javascript:alert(1)"), FALLBACK_IMAGE_PATH);
  assert.equal(proxiedImageUrl("نه-نشانی"), FALLBACK_IMAGE_PATH);
});

test("فهرست مجاز میزبان تصویر فقط ویکی‌مدیاست", () => {
  assert.equal(isAllowedImageHost(WIKI), true);
  assert.equal(isAllowedImageHost("https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/1280px-X.jpg"), true);
  assert.equal(isAllowedImageHost("https://example.com/x.jpg"), false);
  assert.equal(isAllowedImageHost("https://upload.wikimedia.org.evil.com/x.jpg"), false);
});

test("اصل بزرگ ویکی‌مدیا به بندانگشتی ۱۲۸۰ پیکسلی تبدیل می‌شود", () => {
  assert.equal(
    wikimediaThumbUrl(WIKI),
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Baharestan_Parliament_Building_of_Iran.jpg/1280px-Baharestan_Parliament_Building_of_Iran.jpg"
  );
  assert.equal(wikimediaThumbUrl("https://example.com/x.jpg"), "");
});

const proxyRequest = (target) =>
  new Request("https://faslesevom.ir" + proxiedImageUrl(target));

test("پروکسی تصویر مجاز را هم‌دامنه با کش بلند سرو می‌کند", async () => {
  const seen = [];
  const fetchImpl = async (url) => {
    seen.push(url);
    return new Response(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), {
      headers: { "content-type": "image/jpeg", "content-length": "4" }
    });
  };
  const response = await handleImageProxy(proxyRequest(WIKI), {}, null, { fetch: fetchImpl, cache: null });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/jpeg");
  assert.match(response.headers.get("cache-control"), /immutable/);
  // نخست بندانگشتی گرفته می‌شود، نه اصل سنگین.
  assert.match(seen[0], /^https:\/\/thumb\.wikimedia\.org\//);
});

test("پروکسی باز نیست: میزبان ناشناخته ذخیره‌نشده ۴۰۴ می‌گیرد", async () => {
  let fetched = false;
  const response = await handleImageProxy(
    proxyRequest("https://example.com/secret.jpg"),
    { DB: { prepare: () => ({ bind: () => ({ first: async () => null }) }) } },
    null,
    { fetch: async () => { fetched = true; return new Response("x"); }, cache: null }
  );
  assert.equal(response.status, 404);
  assert.equal(fetched, false);
});

test("نشانی ذخیره‌شده در خبر، حتی با میزبان دیگر، از پروکسی سرو می‌شود", async () => {
  const stored = "https://cdn.example.org/cover.jpg";
  const env = { DB: { prepare: () => ({ bind: () => ({ first: async () => ({ found: 1 }) }) }) } };
  const response = await handleImageProxy(proxyRequest(stored), env, null, {
    fetch: async () => new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/png" } }),
    cache: null
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/png");
});

test("شکست منبع به تصویر عمومی اختصاصی برمی‌گردد، نه جای خالی", async () => {
  const response = await handleImageProxy(proxyRequest(WIKI), {}, null, {
    fetch: async () => new Response("no", { status: 503 }),
    cache: null
  });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get("location"), "https://faslesevom.ir/og-image.jpg");
});

test("محتوای غیرتصویری منبع رد و جایگزین می‌شود", async () => {
  const response = await handleImageProxy(proxyRequest(WIKI), {}, null, {
    fetch: async () => new Response("<html></html>", { headers: { "content-type": "text/html" } }),
    cache: null
  });
  assert.equal(response.status, 302);
  assert.match(response.headers.get("location"), /\/og-image\.jpg$/);
});

test("صفحه اصلی هیچ هات‌لینک بیرونی تصویر ندارد", async () => {
  const article = {
    id: "1", title: "خبر", slug: "news-1", lead: "لید", seo_title: "",
    image_url: WIKI, image_alt: "مجلس", published_at: "2026-12-13T10:00:00Z",
    importance_score: 90, desk_title: "حقوق شهروندی", view_count: 3
  };
  const env = {
    DB: {
      prepare: (sql) => {
        const stmt = {
          all: async () => ({ results: sql.includes("FROM desks d WHERE") ? [] : [article] }),
          first: async () => null,
          run: async () => ({})
        };
        return { bind: () => stmt, ...stmt };
      }
    }
  };
  const response = await renderHome({ url: "https://faslesevom.ir/", method: "GET" }, env);
  const html = await response.text();
  assert.doesNotMatch(html, /src="https:\/\/(upload|thumb)\.wikimedia\.org/);
  assert.match(html, /src="\/img\/[A-Za-z0-9_-]+"/);
});

test("مسیر پروکسی و img-src پنل در ورکر ثبت شده‌اند", () => {
  const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
  assert.match(worker, /pathname\.startsWith\("\/img\/"\)/);
  assert.match(worker, /img-src 'self'/);
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.match(panel, /src:imgSrc\(a\.image_url\)/);
  assert.doesNotMatch(panel, /src:a\.image_url/);
});

test("بندانگشتی کوچک نشانی thumb.wikimedia ذخیره‌شده به ۳۳۰ پیکسل تبدیل می‌شود، نه جایگزین", async () => {
  const storedThumb = "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/Fields_of_Zaveh_County.jpg/1280px-Fields_of_Zaveh_County.jpg";
  assert.equal(
    wikimediaThumbUrl(storedThumb, 330),
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/Fields_of_Zaveh_County.jpg/330px-Fields_of_Zaveh_County.jpg"
  );
  const seen = [];
  const request = new Request("https://faslesevom.ir" + proxiedImageUrl(storedThumb) + "?w=330&v=4");
  const response = await handleImageProxy(request, {}, null, {
    fetch: async (url) => {
      seen.push(url);
      return new Response(new Uint8Array([0xff, 0xd8, 0xff]), { headers: { "content-type": "image/jpeg" } });
    },
    cache: null
  });
  assert.equal(response.status, 200);
  assert.match(seen[0], /\/330px-Fields_of_Zaveh_County\.jpg$/);
});

test("بندانگشتی کوچک منبع ذخیره‌شده غیر ویکی‌مدیا با سقف حجم سرو می‌شود، نه جایگزین", async () => {
  const stored = "https://cdn.example.org/thumbnail/cover.webp";
  const env = { DB: { prepare: () => ({ bind: () => ({ first: async () => ({ found: 1 }) }) }) } };
  const request = new Request("https://faslesevom.ir" + proxiedImageUrl(stored) + "?w=330&v=4");
  const ok = await handleImageProxy(request, env, null, {
    fetch: async () => new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/webp" } }),
    cache: null
  });
  assert.equal(ok.status, 200);
  // اصل چندمگابایتی برای قاب کوچک همچنان رد و جایگزین می‌شود.
  const big = await handleImageProxy(request, env, null, {
    fetch: async () => new Response(new Uint8Array(700 * 1024), { headers: { "content-type": "image/webp" } }),
    cache: null
  });
  assert.equal(big.status, 302);
  assert.match(big.headers.get("location"), /\/og-image\.jpg$/);
});

test("عرض بندانگشتی ویکی‌مدیا استاندارد است؛ ۳۲۰ به ۳۳۰ نگاشت می‌شود", async () => {
  const seen = [];
  const request = new Request("https://faslesevom.ir" + proxiedImageUrl(WIKI) + "?w=320&v=4");
  const response = await handleImageProxy(request, {}, null, {
    fetch: async (url) => {
      seen.push(url);
      return new Response(new Uint8Array([0xff, 0xd8, 0xff]), { headers: { "content-type": "image/jpeg" } });
    },
    cache: null
  });
  assert.equal(response.status, 200);
  assert.match(seen[0], /\/330px-Baharestan_Parliament_Building_of_Iran\.jpg$/);
});
