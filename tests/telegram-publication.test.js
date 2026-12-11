import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const delivery=readFileSync(new URL("../src/telegram-publication.js",import.meta.url),"utf8");
const index=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");
const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
const smart=readFileSync(new URL("../src/publication-workflows.js",import.meta.url),"utf8");

test("only the explicit article publication endpoint invokes the shared Telegram delivery helper",()=>{
 assert.ok(index.includes('import { sendPublishedArticleToTelegram } from "./telegram-publication.js"'));
 assert.ok(index.includes('if (status === "published")'));
 assert.ok(!smart.includes('import { sendPublishedArticleToTelegram } from "./telegram-publication.js"'));
 assert.ok(!smart.includes("sendPublishedArticleToTelegram"));
 assert.ok(delivery.includes('publication?.status!=="published"||!publication?.published_at'));
});

test("Telegram delivery is idempotent per article and destination",()=>{
 assert.ok(delivery.includes("SELECT id,status,updated_at FROM article_telegram_deliveries WHERE article_id=? AND channel_id=?"));
 assert.ok(delivery.includes('if(prior?.status==="sent")'));
 assert.ok(delivery.includes("INSERT OR IGNORE INTO article_telegram_deliveries"));
 assert.ok(delivery.includes("status='sending'"));
 assert.ok(delivery.includes("status='sent'"));
});

test("published news are sent with image when available and always include the website link",()=>{
 assert.ok(delivery.includes('"/sendPhoto"'));
 assert.ok(delivery.includes('"/sendMessage"'));
 assert.ok(delivery.includes("https://faslesevom.ir/news/"));
 assert.ok(delivery.includes("article.image_url"));
});

test("historical backfill is manager-only, resumable, oldest-first, and only processes published articles",()=>{
 assert.ok(index.includes('const telegramBackfillPath = "/api/telegram/published-backfill"'));
 assert.ok(index.includes('hasRole(actor, ["admin","chief_editor"])'));
 assert.ok(index.includes("ORDER BY COALESCE(a.published_at,a.created_at) ASC LIMIT 5"));
 assert.ok(index.includes("WHERE a.status='published'"));
 assert.ok(index.includes("article_telegram_deliveries"));
});

test("Telegram settings panel exposes archive backfill progress and re-sends only after an explicit reset confirmation",()=>{
 assert.ok(panel.includes('"/api/telegram/published-backfill"'));
 assert.ok(panel.includes("ارسال مجدد آرشیو خبرهای منتشرشده به تلگرام"));
 assert.ok(panel.includes("/api/telegram/published-backfill?reset=1"));
 assert.ok(panel.includes("ورود به ارسال مجدد آرشیو"));
 assert.ok(panel.includes("ارسال خبرهای منتشرشده قبلی به تلگرام"));
 assert.ok(panel.includes("حتی خبرهایی که قبلاً در سوابق ارسال ثبت شده‌اند"));
 assert.ok(panel.includes("پیام‌های تکراری ایجاد کند"));
 assert.ok(panel.includes("lastPending"));
});

test("Telegram backfill POST reads the reset flag from the request URL and counts remaining articles",()=>{
 assert.ok(index.includes('const resetRequested = url.searchParams.get("reset") === "1";'));
 assert.ok(index.includes("AND EXISTS (SELECT 1 FROM desk_telegram_channels ch WHERE ch.desk_id=a.desk_id AND ch.is_active=1 AND NOT EXISTS (SELECT 1 FROM article_telegram_deliveries x WHERE x.article_id=a.id AND x.channel_id=ch.id AND x.status='sent'))) AS pending_total"));
});
