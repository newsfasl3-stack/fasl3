import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

// دستور شهرام (۲۳ آذر ۱۴۰۵): «در مطالب منتشرشده و فهرست خبرها امکان
// جستجوی خبر را بگذارید». جستجو سروری است و تیتر، لید، متن، نشانی و
// دپارتمان را با یکسان‌سازی نویسه عربی/فارسی و رقم‌ها می‌گردد؛ پالایه
// وضعیت و دپارتمان، شمار نتایج و صفحه‌بندی دارد و دامنه دسترسی دبیر
// دپارتمان تغییر نمی‌کند.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("panel news list has search box, filters, count, clear and pager", () => {
  assert.ok(panel.includes('searchInput.setAttribute("aria-label","جستجوی خبر")'));
  assert.ok(panel.includes('h("option",{value:"published_all"},["منتشرشده"])'));
  assert.ok(panel.includes('h("option",{value:"workflow"},["پیش‌نویس و در گردش کار"])'));
  assert.ok(panel.includes('"پاک‌کردن جستجو"'));
  assert.ok(panel.includes('" خبر با این جستجو پیدا شد."'));
  assert.ok(panel.includes('"خبری با این جستجو پیدا نشد؛'));
  assert.ok(panel.includes('"&q="+encodeURIComponent(searchInput.value.trim())'));
  assert.ok(panel.includes('"&desk_id="+encodeURIComponent(deskFilter.value)'));
  // چیدمان مرتب فرم جستجو (گزارش شهرام «جستجوی خبر بهم ریخته است»):
  // ورودی تمام‌عرض، وضعیت و دپارتمان دو ستون هم‌اندازه، دکمه‌ها ردیف هم‌اندازه.
  assert.ok(panel.includes(".article-search{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))"), "search form must be an equal two-column grid");
  assert.ok(panel.includes(".article-search .article-search-q{grid-column:1/-1}"), "search input must span full width");
  assert.ok(panel.includes(".article-search-actions{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))"), "search buttons must be an equal row");
  assert.ok(panel.includes('h("div",{class:"article-search-actions"},[searchBtn,clearBtn])'), "search buttons must be wrapped in the actions row");
});

function makeEnv() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=OFF");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(dir).sort()) {
    try { db.exec(readFileSync(new URL(file, dir), "utf8")); } catch { /* مهاجرت داده‌ای ناسازگار با sqlite محلی */ }
  }
  db.exec("PRAGMA foreign_keys=OFF");
  const DB = {
    prepare(sql) {
      return {
        _values: [],
        bind(...values) { this._values = values; return this; },
        async all() { return { results: db.prepare(sql).all(...this._values) }; },
        async first() { return db.prepare(sql).get(...this._values) || null; },
        async run() {
          const info = db.prepare(sql).run(...this._values);
          return { meta: { changes: Number(info.changes) } };
        }
      };
    },
    async batch(statements) {
      const out = [];
      for (const stmt of statements) out.push(await stmt.run());
      return out;
    }
  };
  return { db, env: { DB, AUTH_SECRET: "test-auth-secret-at-least-32-chars-long" } };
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

test("server search: normalization, fields, status/desk filters, total, scope", async () => {
  const { db, env } = makeEnv();
  try {
    // مهاجرت‌ها خبر منتشرشده بذری دارند و با رشدشان خبرهای این تست از
    // صفحه اول ۲۰۰تایی بیرون می‌افتادند؛ تست فقط داده خودش را می‌سنجد.
    db.exec("DELETE FROM articles");
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('admin-1','مدیر سایت','admin@example.com','x','active'),
        ('dept-1','دبیر حقوق شهروندی','dept@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin'),('dept-1','role-dept-citizenship-editor');
      INSERT INTO org_unit_members (id,org_unit_id,user_id,role_id)
        VALUES ('m1','org-dept-citizenship','dept-1','role-dept-citizenship-editor');
    `);
    const ins = db.prepare("INSERT INTO articles (id,desk_id,title,slug,lead,body,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)");
    const t = "2026-12-14T08:00:00.000Z";
    ins.run("a1", "desk-rights", "وکالت زبرجدی در سال ۱۴۹۹", "advocacy-1499", "لید", "متن خبر", "published", t, t);
    ins.run("a2", "desk-economy", "بازار مسکن", "housing-market", "لید", "درباره وکالت زبرجدی و قرارداد", "draft", t, t);
    ins.run("a3", "desk-rights", "خبر اصلاح‌شده", "corrected-item", "لید", "متن", "corrected", t, t);
    const call = async (sub, path) => {
      const res = await worker.fetch(new Request("https://faslesevom.ir" + path, {
        headers: { Authorization: "Bearer " + await tokenFor(env, sub) }
      }), env);
      return { status: res.status, body: await res.json() };
    };

    // نویسه عربی و رقم لاتین همان نتیجه فارسی را می‌دهد و متن هم جستجو می‌شود.
    let r = await call("admin-1", "/api/articles?q=" + encodeURIComponent("زبرجدي"));
    assert.equal(r.status, 200);
    assert.equal(r.body.total, 2);
    r = await call("admin-1", "/api/articles?q=1499");
    assert.deepEqual(r.body.articles.map((a) => a.id), ["a1"]);
    // نشانی و نام دپارتمان هم در دامنه جستجوست.
    r = await call("admin-1", "/api/articles?q=housing-market");
    assert.deepEqual(r.body.articles.map((a) => a.id), ["a2"]);
    // پالایه منتشرشده، اصلاح‌شده را هم شامل می‌شود؛ پیش‌نویس جدا است.
    r = await call("admin-1", "/api/articles?status=published_all&limit=200");
    assert.ok(r.body.articles.some((a) => a.id === "a1") && r.body.articles.some((a) => a.id === "a3"));
    assert.ok(!r.body.articles.some((a) => a.id === "a2"));
    assert.ok(r.body.total >= 2);
    r = await call("admin-1", "/api/articles?status=workflow&q=" + encodeURIComponent("زبرجدی"));
    assert.deepEqual(r.body.articles.map((a) => a.id), ["a2"]);
    // صفحه‌بندی و شمار کل حفظ می‌شود.
    r = await call("admin-1", "/api/articles?limit=1&offset=1");
    assert.equal(r.body.articles.length, 1);
    assert.ok(r.body.total >= 3);
    // دبیر دپارتمان فقط دامنه خودش را می‌بیند، حتی با جستجو.
    r = await call("dept-1", "/api/articles?q=" + encodeURIComponent("زبرجدی"));
    assert.deepEqual(r.body.articles.map((a) => a.id), ["a1"]);
    assert.equal(r.body.total, 1);
  } finally {
    db.close();
  }
});
