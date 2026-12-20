import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const delivery=readFileSync(new URL("../src/telegram-publication.js",import.meta.url),"utf8");
const index=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");
const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
const smart=readFileSync(new URL("../src/publication-workflows.js",import.meta.url),"utf8");
const main=readFileSync(new URL("../src/main.js",import.meta.url),"utf8");
test("automatic workflows share the publication gate before Telegram delivery",()=>{
 assert.ok(index.includes("publishAutomaticArticle"));
 assert.ok(smart.includes('import { publishAutomaticArticle } from "./index.js"'));
 assert.ok(smart.includes("publishAutomaticArticle(env"));
 assert.ok(delivery.includes('publication?.status!=="published"||!publication?.published_at'));
});
test("Telegram delivery is at-most-once per article and destination",()=>{
 assert.ok(delivery.includes("SELECT id,status,updated_at FROM article_telegram_deliveries WHERE article_id=? AND channel_id=?"));
 assert.ok(delivery.includes('if(prior&&prior.status!=="pending")'));
 assert.ok(delivery.includes("INSERT OR IGNORE INTO article_telegram_deliveries"));
 assert.ok(delivery.includes("WHERE id=? AND status='pending'"));
 assert.ok(delivery.includes("status='sending'"));
 assert.ok(delivery.includes("status='sent'"));
 assert.ok(!delivery.includes("status IN ('pending','failed')"));
});
test("published news are sent with image when available and include the website link",()=>{
 assert.ok(delivery.includes('"/sendPhoto"'));assert.ok(delivery.includes('"/sendMessage"'));
 assert.ok(delivery.includes("shortUrl(article.slug,publishedSlugs)")); // لینک کوتاه /n/<code> به دستور شهرام ۲۹ آذر ۱۴۰۵assert.ok(delivery.includes("article.image_url"));
});
test("historical backfill remains manager-only and sends only unsent published articles",()=>{
 assert.ok(index.includes('const telegramBackfillPath = "/api/telegram/published-backfill"'));
 assert.ok(index.includes('hasRole(actor, ["admin","chief_editor"])'));
 assert.ok(index.includes("sendPendingPublishedArticlesToTelegram(env,{limit:5})"));
 // سوابق ارسال هرگز بازنشانی نمی‌شود؛ مسیر reset به‌کلی حذف شده است.
 assert.ok(!index.includes("resetRequested"));
 assert.ok(!index.includes("reset=1"));
 assert.ok(delivery.includes("export async function sendPendingPublishedArticlesToTelegram"));
 assert.ok(delivery.includes("WHERE a.status='published' AND COALESCE(a.content_type,'news')='news' AND a.published_at IS NOT NULL"));
 assert.ok(delivery.includes("x.status IN ('sent','failed','sending')"));
 assert.ok(delivery.includes("ORDER BY COALESCE(a.published_at,a.created_at) ASC LIMIT ?"));
});
test("panel backfill sends only unsent articles and never resets delivery records",()=>{
 assert.ok(panel.includes('"/api/telegram/published-backfill"'));
 assert.ok(panel.includes("ارسال خبرهای منتشرشده ارسال‌نشده به تلگرام"));
 assert.ok(panel.includes("فقط خبرهای منتشرشده‌ای که هنوز به تلگرام فرستاده نشده‌اند"));
 assert.ok(!panel.includes("/api/telegram/published-backfill?reset=1"));
 assert.ok(panel.includes("lastPending"));
});
test("scheduled runs auto-send fresh unsent articles to Telegram, guarded and paced",()=>{
 assert.ok(main.includes("sendPendingPublishedArticlesToTelegram"));assert.ok(main.includes('from "./telegram-publication.js"'));
 assert.ok(main.includes("sendPendingPublishedArticlesToTelegram(env, { limit: 5, sinceDays: 7 })"));
 assert.ok(main.includes("await sendFreshPublishedToTelegram(env);"));
 assert.ok(delivery.includes("sinceDays"));
 assert.ok(delivery.includes("await sleep(paceMs)"));
});
