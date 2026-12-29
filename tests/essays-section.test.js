import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const LEGAL_PARA = "حق سلامت و حق درمان بیماران در اصل ۲۹ قانون اساسی به رسمیت شناخته شده و دولت مکلف به تأمین خدمات درمانی است و قانون برنامه هفتم توسعه وزارت بهداشت درمان و آموزش پزشکی را موظف کرده است پوشش بیمه‌ای بیماران را کامل کند و سازمان بیمه سلامت مکلف است هزینه دارو را بپردازد و بیمار می‌تواند برای دریافت پوشش به سازمان بیمه سلامت مراجعه کند و اعتراض خود را ثبت کند و پیگیری کند و اگر درخواست او رد شد به دادگاه مراجعه کند.";
const BODY = Array.from({ length: 6 }, () => LEGAL_PARA).join("\n\n");

function makeEnv() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=OFF");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(dir).sort()) {
    try { db.exec(readFileSync(new URL(file, dir), "utf8")); } catch {}
  }
  db.exec("PRAGMA foreign_keys=OFF");
  const DB = {
    prepare(sql) {
      return {
        _values: [],
        bind(...values) { this._values = values.map(v => v instanceof ArrayBuffer ? new Uint8Array(v) : v); return this; },
        async all() { return { results: db.prepare(sql).all(...this._values) }; },
        async first() { return db.prepare(sql).get(...this._values) || null; },
        async run() { const info = db.prepare(sql).run(...this._values); return { meta: { changes: Number(info.changes) } }; }
      };
    },
    async batch(statements) { const out = []; for (const s of statements) out.push(await s.run()); return out; }
  };
  return { db, env: { DB, AUTH_SECRET: "test-auth-secret-at-least-32-chars-long", GEMINI_API_KEY: "test-key", FABLEAI_API_KEY: "test-key" } };
}
async function tokenFor(env, sub) {
  const enc = new TextEncoder();
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const head = b64(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64(enc.encode(JSON.stringify({ sub, iat: 1, exp: Math.floor(Date.now() / 1000) + 3600 })));
  const key = await crypto.subtle.importKey("raw", enc.encode(env.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(head + "." + body));
  return head + "." + body + "." + b64(new Uint8Array(sig));
}

test("panel has مقالات tab with manual and automatic creation", () => {
  assert.ok(panel.includes('["essays","مقالات"]'));
  assert.ok(panel.includes("ساخت دستی مقاله"));
  assert.ok(panel.includes("ساخت خودکار مقاله از سوژه"));
  // انتشار مقاله تأیید نهایی مدیر ارشد است؛ زیر حداقل هم دکمه انتشار/ویرایش ندارد.
  assert.ok(panel.includes('["تأیید نهایی و انتشار"]'));
  assert.ok(panel.includes('a.status!=="published"&&!isBelowMinimum(a)&&!canFinalPublish(a)'));
  assert.ok(panel.includes("در انتظار تأیید نهایی مدیر ارشد"));
});

test("manual essay: create, editorial publish, public pages, excluded from news", async (t) => {
  const { db, env } = makeEnv();
  try {
    db.exec(`INSERT INTO users (id,display_name,email,password_hash,status) VALUES ('admin-1','مدیر سایت','admin@example.com','x','active');
             INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin');`);
    const token = await tokenFor(env, "admin-1");
    const call = (path, method, body) => worker.fetch(new Request("https://faslesevom.ir" + path, {
      method, headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined
    }), env, { waitUntil() {} });

    const created = await call("/api/essays", "POST", { title: "مقاله آزمایشی درباره حق دادخواهی", lead: "لید مقاله", body: BODY, author_name: "نویسنده نمونه", desk_id: "desk-rights", slug: "test-essay" });
    assert.equal(created.status, 201, await created.clone().text());
    const essay = (await created.json()).essay;
    assert.equal(essay.content_type, "article");

    const before = await worker.fetch(new Request("https://faslesevom.ir/articles/test-essay"), env, { waitUntil() {} });
    assert.equal(before.status, 404);

    db.exec("UPDATE articles SET image_url='https://faslesevom.ir/media/essay.jpg' WHERE id='" + essay.id + "'");
    const published = await call("/api/essays/" + essay.id + "/publish", "POST", {});
    assert.equal(published.status, 200, await published.clone().text());
    assert.equal((await published.json()).url, "https://faslesevom.ir/articles/test-essay");

    const pageRes = await worker.fetch(new Request("https://faslesevom.ir/articles/test-essay"), env, { waitUntil() {} });
    assert.equal(pageRes.status, 200);
    const pageHtml = await pageRes.text();
    assert.match(pageHtml, /مقاله آزمایشی درباره حق دادخواهی/);
    assert.match(pageHtml, /نویسنده: نویسنده نمونه/);
    assert.match(pageHtml, /article-home-return/);
    assert.match(pageHtml, /<span class="kicker">مقالات<\/span>/);

    const list = await worker.fetch(new Request("https://faslesevom.ir/articles"), env, { waitUntil() {} });
    assert.equal(list.status, 200);
    const listHtml = await list.text();
    assert.match(listHtml, /test-essay/);
    assert.match(listHtml, /<span class="tag">مقالات<\/span>/);

    const home = await worker.fetch(new Request("https://faslesevom.ir/"), env, { waitUntil() {} });
    const homeHtml = await home.text();
    assert.match(homeHtml, /<details class="section wrap home-sec home-articles" id="articles" open>/);
    assert.match(homeHtml, /تازه‌ترین مقالات/);
    assert.doesNotMatch(homeHtml, /همه مقالات/);
    assert.match(homeHtml, /\/articles\/test-essay/);
    assert.match(homeHtml, /نویسنده نمونه/);
    const articlesSection = homeHtml.slice(homeHtml.indexOf('id="articles"'), homeHtml.indexOf('id="popular"'));
    assert.match(articlesSection, /<span class="tag">مقالات<\/span>/);
    assert.doesNotMatch(articlesSection, /<span class="tag">حقوق شهروندی<\/span>/);
    // ترتیب صفحه اول: اسلایدر، تازه‌ترین خبرها، مقالات، پربازدیدها
    assert.ok(homeHtml.indexOf('featured-slider') < homeHtml.indexOf('id="latest"'));
    assert.ok(homeHtml.indexOf('id="latest"') < homeHtml.indexOf('id="articles"'));
    assert.ok(homeHtml.indexOf('id="articles"') < homeHtml.indexOf('id="popular"'));
    assert.ok(!homeHtml.includes('href="/news/test-essay"'));
    // دو مقاله آخر مثل بخش‌های دیگر در اسلایدر صفحه اصلی با برچسب مقالات‌اند
    const slider = homeHtml.slice(homeHtml.indexOf("featured-slider"), homeHtml.indexOf('id="latest"'));
    assert.match(slider, /\/articles\/test-essay/);
    assert.match(slider, /<span class="kicker">مقالات<\/span>/);
    // نقطه‌های تعویض اسلاید نمایش داده نمی‌شوند؛ فلش‌ها و چرخش خودکار می‌مانند
    assert.doesNotMatch(homeHtml, /featured-dots|data-featured-dot/);
    assert.match(slider, /data-featured-prev/);
    assert.match(slider, /data-featured-next/);
    assert.match(homeHtml, /setInterval\(function\(\)\{show\(index\+1\)\},delay\)/);

    const sitemap = await worker.fetch(new Request("https://faslesevom.ir/sitemap.xml"), env, { waitUntil() {} });
    const sitemapXml = await sitemap.text();
    assert.match(sitemapXml, /\/articles\/test-essay/);
    assert.ok(!sitemapXml.includes("/news/test-essay"));
  } finally { db.close(); }
});

test("automatic essay generation from subject creates draft awaiting approval", async (t) => {
  const { db, env } = makeEnv();
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  try {
    db.exec(`INSERT INTO users (id,display_name,email,password_hash,status) VALUES ('admin-1','مدیر سایت','admin@example.com','x','active');
             INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin');`);
    globalThis.fetch = async (url) => {
      const u = String(url);
      if (u.includes("generativelanguage.googleapis.com")) {
        const out = { title: "حق دادخواهی و دسترسی مردم به دادگاه صالح", lead: "به گزارش فصل سوم، دسترسی به دادگاه حق هر شهروند است.", body: BODY + "\n\nاصل ۳۴ قانون اساسی حق دادخواهی و حق دسترسی به دادگاه صالح را برای هر شهروند به رسمیت شناخته و قوه قضاییه مکلف است این دسترسی را بدون تبعیض فراهم کند. شهروند می‌تواند دادخواست خود را در دادگاه صالح ثبت کند و با رسید ثبت، مسیر رسیدگی را پیگیری کند؛ اگر دسترسی او به دادگاه بسته شود، چه نهادی پاسخ‌گوی نقض حق دادخواهی خواهد بود؟", seo_title: "حق دادخواهی", meta_description: "مقاله", image_queries: ["courthouse"], image_alt: "دادگاه", claims: [] };
        return new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(out) }], candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] }), { status: 200, headers: { "content-type": "application/json" } });
      }
      return new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } });
    };
    const token = await tokenFor(env, "admin-1");
    const res = await worker.fetch(new Request("https://faslesevom.ir/api/essays", {
      method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ mode: "auto", subject: "حق دادخواهی", lead: "زاویه دسترسی به دادگاه", author_name: "تحریریه فصل سوم", desk_id: "desk-rights" })
    }), env, { waitUntil() {} });
    assert.equal(res.status, 201, await res.clone().text());
    const data = await res.json();
    assert.equal(data.essay.status, "editing");
    assert.equal(data.essay.content_type, "article");
    assert.ok(!data.essay.lead.startsWith("به گزارش فصل سوم"));
    assert.equal(db.prepare("SELECT content_type FROM articles WHERE id=?").get(data.essay.id).content_type, "article");
  } finally { db.close(); }
});

test("references field and move-to-articles wiring", async () => {
  const fs = await import("node:fs");
  const panel = fs.readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  const home = fs.readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
  const index = fs.readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(panel, /منابع و مستندات \(اختیاری\)/);
  assert.match(panel, /__articles__/);
  assert.match(home, /article-references/);
  assert.match(index, /references_text/);
  assert.match(index, /moveToArticles/);
});

test("مقالات option in all department selects and بخش خبری label", async () => {
  const fs = await import("node:fs");
  const panel = fs.readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.ok((panel.match(/__articles__/g) || []).length >= 7);
  assert.match(panel, /field\("بخش خبری",desk\)/);
  assert.match(panel, /انتخاب بخش خبری/);
  assert.doesNotMatch(panel, /دپارتمان خبری/);
});
