import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { startRadarSubjectSelection, beginRadarSubjectDrafting } from "../src/subject-selection.js";
import { runDrafts } from "../src/drafts.js";
import worker from "../src/worker.js";

// شبیه‌سازی سرتاسری چرخه تولید: انتخاب سوژه تازه رادار ← طبقه‌بندی ←
// منابع مکمل ← تدوین ← تصویر ← راستی‌آزمایی (ناتمام، تک‌منبع معتبر) ←
// «منتظر تأیید انتشار» ← تأیید تحریریه و انتشار با یک لمس ← صفحه عمومی
// و sitemap. فقط شبکه بیرونی (Gemini، صفحه منبع، Commons) در مرز mock
// می‌شود؛ همه گذارهای وضعیت و دروازه‌ها کد واقعی‌اند.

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
        // D1 ArrayBuffer را می‌پذیرد، ولی node:sqlite در Node 22 (محیط CI)
        // فقط TypedArray می‌بندد؛ تبدیل در مرز شبیه‌سازی، معنای D1 را نگه می‌دارد.
        bind(...values) {
          this._values = values.map((value) => value instanceof ArrayBuffer ? new Uint8Array(value) : value);
          return this;
        },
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
  return { db, env: { DB, GEMINI_API_KEY: "test-key", FABLEAI_API_KEY: "test-key", GEMINI_MODEL: "gemini-3.5-flash-lite", AUTH_SECRET: "test-auth-secret-at-least-32-chars-long" } };
}

const BODY = Array.from({ length: 5 }, (_, p) =>
  Array.from({ length: 55 }, () => "واژه").join(" ")
).join("\n\n") + "\n\nحق مالکیت و حق امنیت حساب شهروندان با برداشت غیرمجاز اینترنتی نقض می‌شود و ماده ۱ قانون جرایم رایانه‌ای دسترسی غیرمجاز به داده‌های بانکی را جرم دانسته است؛ بانک مرکزی جمهوری اسلامی ایران و نیروی انتظامی مکلف‌اند مسیر بازگشت مبالغ و شناسایی عاملان را تا نتیجه نهایی پیگیری کنند و گزارش آن را به مالباختگان بدهند.\n\nشهروند زیان‌دیده می‌تواند برای ثبت شکایت و مطالبه جبران خسارت به دادسرای محل وقوع جرم مراجعه کند و رسید پیگیری را نگه دارد تا استرداد مبلغ از مسیر قضایی دنبال شود؛ اگر بازگشت پول در پرونده‌ای ناتمام بماند، چه نهادی پاسخ‌گوی تأخیر و جبران زیان شهروند خواهد بود؟";
const SOURCE_HTML = "<html><body><article>" + "فرمانده انتظامی بندرترکمن از شناسایی برداشت غیرمجاز اینترنتی از حساب شهروندان و بازگشت مبالغ خبر داد. ".repeat(12) + "</article></body></html>";

function mockFetch() {
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes("generativelanguage.googleapis.com")) {
      const payload = JSON.parse(init.body);
      const userText = payload.contents[0].parts.map((part) => part.text || "").join("\n");
      const out = payload.contents[0].parts.some((part) => part.inlineData)
        ? { description_fa: "ساختمان بانک دیده می‌شود", reason_fa: "مرتبط و تشخیص‌پذیر است", visible_text_fa: "", relevant: true, recognizable_at_glance: true, persons_present: false, person_is_subject: false, child_face_present: false, unveiled_woman_present: false, watermark_or_logo_present: false, persian_phrase_exact: false, flags_present: false, prominent_text_present: false, screenshot_or_document: false, sensitive_content: false }
        : userText.includes("تطبیق خبر")
        ? { matches: [] }
        : {
            title: "برداشت غیرمجاز از حساب شهروندان بندرترکمنی چگونه جبران شد؟",
            lead: "به گزارش فصل سوم، مبالغ برداشت‌شده به حساب شهروندان بندرترکمنی بازگشت و حق مالکیت آنان بر موجودی حساب احیا شد.",
            body: BODY,
            seo_title: "برداشت غیرمجاز بندرترکمن",
            meta_description: "بازگشت مبالغ برداشت غیرمجاز به حساب شهروندان بندرترکمنی و تکلیف نظارت بانکی.",
            image_queries: ["bank building exterior"],
            image_alt: "ساختمان بانک",
            claims: ["مبالغ برداشت غیرمجاز به حساب شهروندان بندرترکمنی بازگشت."]
          };
      return Response.json({ content: [{ type: "text", text: JSON.stringify(out) }], candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] });
    }
    if (u.includes("commons.wikimedia.org")) {
      return Response.json({ query: { pages: [{
        index: 1, title: "File:Bank building exterior.jpg",
        imageinfo: [{
          url: "https://upload.wikimedia.org/bank.jpg",
          thumburl: "https://thumb.wikimedia.org/thumb/bank.jpg/1024px-bank.jpg",
          descriptionurl: "https://commons.wikimedia.org/wiki/File:Bank_building_exterior.jpg",
          width: 1600, height: 900, mime: "image/jpeg",
          extmetadata: {
            LicenseShortName: { value: "CC BY 4.0" },
            Artist: { value: "Test Photographer" },
            ObjectName: { value: "Bank building exterior" },
            ImageDescription: { value: "Exterior of a bank building" },
            Categories: { value: "Banks" },
            DateTimeOriginal: { value: "2026-12-20 10:00:00" }
          }
        }]
      }] } });
    }
    if (u.includes("wikimedia.org")) {
      const bytes = new Uint8Array(6000);
      bytes[0] = 0xff; bytes[1] = 0xd8; bytes[2] = 0xff;
      return new Response(bytes, { headers: { "content-type": "image/jpeg", "content-length": String(bytes.length) } });
    }
    if (u.includes("mehrnews.com")) {
      if ((init.method || "GET") === "HEAD") return new Response(null, { status: 200 });
      return new Response(SOURCE_HTML, { headers: { "content-type": "text/html" } });
    }
    throw new Error("unexpected fetch in simulation: " + u);
  };
  return () => { globalThis.fetch = original; };
}

async function adminToken(env) {
  const enc = new TextEncoder();
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const head = b64(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64(enc.encode(JSON.stringify({ sub: "admin-1", iat: 1, exp: Math.floor(Date.now() / 1000) + 3600 })));
  const key = await crypto.subtle.importKey("raw", enc.encode(env.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(head + "." + body));
  return head + "." + body + "." + b64(new Uint8Array(sig));
}

test("full cycle: selected subject reaches one-tap publish in minutes, even when machine verification cannot complete", async () => {
  const { db, env } = makeEnv();
  const restore = mockFetch();
  try {
    const now = new Date().toISOString();
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES ('admin-1','مدیر سایت','admin@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin');
      UPDATE radar_sources SET desk_id='desk-rights',is_active=1 WHERE id='radar-mehr';
      INSERT INTO radar_items (id,source_id,title,summary,item_url,published_at,discovered_at,status,ai_score,ai_desk_code,ai_geography,translated_at)
      VALUES ('r1','radar-mehr','برداشت غیرمجاز از حساب شهروندان بندرترکمنی',
        'فرمانده انتظامی بندرترکمن از شناسایی پنج مورد برداشت غیرمجاز اینترنتی از حساب‌های بانکی شهروندان و بازگرداندن تمامی مبالغ به حساب مالباختگان خبر داد.',
        'https://www.mehrnews.com/news/1','${now}','${now}','new',90,'citizenship','domestic','${now}');
    `);
    const actor = { id: "admin-1", roles: ["admin"], departmentDeskIds: [], departmentDeskCodes: [] };

    // ۱) انتخاب سوژه و آغاز تدوین
    const selection = await startRadarSubjectSelection(env, { radarItemId: "r1", selectedFrom: "panel", channel: "site", actor, input: { auto_publish: false } });
    assert.equal(selection.shouldStartDraft, true);
    const handoff = await beginRadarSubjectDrafting(env, { workflowId: selection.workflowId, radarItemId: "r1" });
    assert.equal(handoff.started, true);

    // ۲) تدوین + تصویر + راستی‌آزمایی در همان اجرا
    const result = await runDrafts(env, { radarItemId: "r1", workflowId: selection.workflowId });
    assert.equal(result.created, 1);
    assert.equal(result.imagesAttached, 1);

    const article = db.prepare("SELECT * FROM articles WHERE story_idea_id=?").get(selection.storyIdeaId);
    assert.ok(article, "article created");
    assert.equal(article.status, "editing");
    assert.ok(article.image_url && article.image_license, "licensed image attached");

    // ۳) راستی‌آزمایی ماشینی تک‌منبع کامل نمی‌شود؛ گردش نباید در
    // in_progress بماند: باید منتظر تأیید نهایی انسان باشد.
    const workflow = db.prepare("SELECT status,current_step,input_json FROM publication_workflows WHERE id=?").get(selection.workflowId);
    assert.equal(workflow.status, "waiting_user", "workflow must park at final approval, not stall in_progress: " + workflow.status + " / " + workflow.current_step);
    assert.match(JSON.parse(workflow.input_json).stop_reason || "", /تأیید تحریریه|تأیید نهایی/);

    // ۴) یک لمس در «منتظر تأیید انتشار»: تأیید تحریریه + انتشار
    const token = await adminToken(env);
    const headers = { authorization: "Bearer " + token, "content-type": "application/json" };
    const approval = await worker.fetch(new Request("https://faslesevom.ir/api/articles/" + article.id + "/editorial-approval", { method: "POST", headers, body: "{}" }), env, { waitUntil() {} });
    assert.equal(approval.status, 200, await approval.clone().text());
    const publish = await worker.fetch(new Request("https://faslesevom.ir/api/articles/" + article.id, { method: "PATCH", headers, body: JSON.stringify({ status: "published", explicit_publish: true }) }), env, { waitUntil() {} });
    assert.equal(publish.status, 200, await publish.clone().text());

    const published = db.prepare("SELECT status,slug,published_at FROM articles WHERE id=?").get(article.id);
    assert.equal(published.status, "published");
    assert.ok(published.published_at);
    assert.equal(db.prepare("SELECT status FROM publication_workflows WHERE id=?").get(selection.workflowId).status, "completed");

    // ۵) صفحه عمومی و sitemap
    const page = await worker.fetch(new Request("https://faslesevom.ir/news/" + published.slug), env, { waitUntil() {} });
    assert.equal(page.status, 200);
    assert.match(await page.text(), /برداشت غیرمجاز/);
    const sitemap = await worker.fetch(new Request("https://faslesevom.ir/sitemap.xml"), env, { waitUntil() {} });
    assert.equal(sitemap.status, 200);
    assert.ok((await sitemap.text()).includes("/news/" + published.slug));
  } finally {
    restore();
    db.close();
  }
});

test("workflow stuck over two hours with a ready draft parks at final approval instead of failing", async () => {
  const { db, env } = makeEnv();
  try {
    const old = new Date(Date.now() - 2.3 * 3600 * 1000).toISOString();
    db.exec(`
      INSERT INTO articles (id,desk_id,title,slug,lead,body,status,image_url,image_source_url,image_license,created_at,updated_at)
      VALUES ('a-stuck','desk-rights','خبر آماده','stuck-ready','لید','${BODY.replace(/\n/g, " ")}','editing',
        'https://faslesevom.ir/media/x.jpg','https://commons.wikimedia.org/wiki/File:X.jpg','CC BY 4.0','${old}','${old}');
      INSERT INTO sources (id,title,source_type,url,reliability_note) VALUES ('s-mehr','خبرگزاری مهر','media','https://www.mehrnews.com/news/9','خبرگزاری معتبر');
      INSERT INTO article_sources (article_id,source_id,note) VALUES ('a-stuck','s-mehr','منبع اصلی');
      INSERT INTO article_claims (id,article_id,claim_text,status) VALUES ('c1','a-stuck','ادعای خبر','unverifiable');
      INSERT INTO editorial_review_queue (id,article_id,classification,status,reason,created_at,updated_at)
      VALUES ('q-stuck','a-stuck','standard','awaiting_fact_check','در انتظار شواهد','${old}','${old}');
      INSERT INTO publication_workflows (id,mode,channel,status,current_step,progress,steps_json,article_id,input_json,created_at,updated_at)
      VALUES ('w-stuck','automatic','site','in_progress','راستی‌آزمایی ادعاها',57,'[]','a-stuck','{"stall_recovery_attempts":3}','${old}','${old}');
    `);
    const { recoverStaleAutomaticWorkflows } = await import("../src/drafts.js");
    const result = await recoverStaleAutomaticWorkflows(env, { limit: 4 });
    assert.equal(result.failed, 0);
    assert.equal(db.prepare("SELECT status FROM publication_workflows WHERE id='w-stuck'").get().status, "waiting_user");
  } finally { db.close(); }
});

test("panel one-tap path and awaiting list include fact-check-parked standard news", () => {
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.ok(panel.includes('status=awaiting_fact_check'));
  // خطای تأیید تحریریه بی‌صدا بلعیده نمی‌شود؛ روی کارت دیده می‌شود
  assert.ok(panel.includes("تأیید تحریریه ثبت نشد"));
  assert.ok(!panel.includes('/editorial-approval","POST",{}).catch(function(){})'));
  assert.ok(panel.includes('openPage("finalapproval","view")}},["تأیید نهایی و انتشار"]'));
});
