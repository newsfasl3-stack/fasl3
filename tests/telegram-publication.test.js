import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const delivery=readFileSync(new URL("../src/telegram-publication.js",import.meta.url),"utf8");
const index=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");
const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
const smart=readFileSync(new URL("../src/publication-workflows.js",import.meta.url),"utf8");

test("all normal published articles use one shared Telegram delivery helper",()=>{
 assert.ok(index.includes('import { sendPublishedArticleToTelegram } from "./telegram-publication.js"'));
 assert.ok(index.includes('if (status === "published")'));
 assert.ok(smart.includes('import { sendPublishedArticleToTelegram } from "./telegram-publication.js"'));
 assert.ok(smart.includes("await sendPublishedArticleToTelegram(env,article)"));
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

test("old archive backfill is intentionally absent because legacy-domain articles were removed",()=>{
 assert.ok(!index.includes("/api/telegram/published-backfill"));
 assert.ok(!panel.includes("/api/telegram/published-backfill"));
});

test("Telegram settings remain focused on bot and destination configuration",()=>{
 assert.ok(panel.includes("عیب‌یابی اتصال ربات"));
 assert.ok(panel.includes("مقصدهای فعال تلگرام"));
});
