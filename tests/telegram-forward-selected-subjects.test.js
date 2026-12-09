import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const otherDeskMigration = readFileSync(new URL("../migrations/0050_other_editorial_desk.sql", import.meta.url), "utf8");

test("selecting a Telegram radar subject starts the automatic drafting pipeline", () => {
  assert.match(radar, /if\(p\[0\]==="take"\)/);
  assert.match(radar, /tgStartAutomaticDrafting\(env,cid,p\[1\],ctx\)/);
  assert.match(radar, /function tgStartAutomaticDrafting\(/);
  assert.match(radar, /runDrafts\(env,\{radarItemId:itemId,suppressTelegramNotificationForRadarItemId:itemId\}\)/);
  assert.match(drafts, /row\.item_id !== suppressNotificationRadarItemId/);
  assert.match(drafts, /notifyTelegramDraftReady/);
  assert.match(drafts, /row\.item_id !== suppressNotificationRadarItemId/);
  assert.match(worker, /telegramWebhook\(request, env, ctx\)/);
});

test("automatic selection promotes the subject to its AI-assigned active editorial desk", () => {
  assert.match(radar, /const deskCodes=\{citizenship:"rights",society:"society",education:"education-public",business:"economy",multimedia:"multimedia",international:"world",other:"other"\}/);
  const telegramForwardStart = radar.indexOf("async function tgForwardSelectedItem");
  const telegramForwardEnd = radar.indexOf("function tgStartAutomaticDrafting", telegramForwardStart);
  assert.doesNotMatch(radar.slice(telegramForwardStart, telegramForwardEnd), /ai_desk_code==="other".*قابل ارجاع نیست/);
  assert.match(radar, /const otherDesk=item\.ai_desk_code==="other"\?await env\.DB\.prepare\("SELECT id FROM desks WHERE code='other' AND is_active=1 LIMIT 1"\)\.first\(\):null/);
  assert.match(radar, /targetDeskId=otherDesk\?\.id\|\|item\.desk_id/);
  assert.match(otherDeskMigration, /desk-other.*other.*سایر/);
  assert.match(otherDeskMigration, /org-dept-other.*department-other.*دپارتمان سایر/);
  assert.match(radar, /o\.unit_type='editorial' AND o\.is_active=1/);
  assert.match(radar, /group_purpose='editorial' AND is_active=1/);
  assert.match(radar, /priorReview\?\.classification==="blocked"\|\|priorReview\?\.status==="rejected"/);
  assert.match(radar, /item\.ai_desk_code==="international"/);
  assert.match(drafts, /item\.review_status === "manager_review" \|\| item\.review_classification === "manager_review"/);
  assert.match(drafts, /q\.status<>'rejected' AND q\.classification<>'blocked'/);
  assert.match(radar, /UPDATE radar_items SET status='promoted',story_idea_id=\?/);
  assert.match(radar, /INSERT INTO story_ideas[\s\S]*WHERE EXISTS \(SELECT 1 FROM radar_items WHERE id=\? AND story_idea_id=\?\)/);
});

test("selection is idempotent and duplicate callbacks resume drafting without duplicate articles", () => {
  assert.match(radar, /status==="promoted"&&item\.story_idea_id/);
  assert.match(radar, /result=await runDrafts\(env,\{radarItemId:itemId,suppressTelegramNotificationForRadarItemId:itemId\}\)/);
  assert.match(drafts, /NOT EXISTS \(SELECT 1 FROM articles a WHERE a\.story_idea_id=i\.story_idea_id\)/);
});

test("Telegram no longer requires a separate manual forward button after selecting a subject", () => {
  const start = radar.indexOf("async function tgShowFlow");
  const end = radar.indexOf("export async function setupTelegramBot", start);
  const flow = radar.slice(start, end);
  assert.doesNotMatch(flow, /callback_data:"forward:"\+item\.id/);
  assert.match(flow, /در صف تدوین خودکار/);
});

test("automatic drafting prepares the article but never publishes it", () => {
  assert.match(drafts, /انتشار نهایی همیشه اقدام انسانی است/);
  assert.match(drafts, /published: 0/);
  assert.match(radar, /تأیید نهایی یا اصلاح توسط دبیر دپارتمان/);
  assert.match(radar, /panel\/articles\//);
  assert.match(radar, /Telegram manager decision notification failed/);
});


test("paused editorial departments remain visible in Telegram as read-only history", () => {
  const menuStart = radar.indexOf("async function tgMenu");
  const deskStart = radar.indexOf("async function tgShowDesk");
  const forwardStart = radar.indexOf("async function tgForwardSelectedItem");
  const menu = radar.slice(menuStart, deskStart);
  const deskViews = radar.slice(deskStart, forwardStart);
  assert.match(menu, /MAX\(CASE WHEN o\.is_active=1 AND d\.is_active=1 THEN 1 ELSE 0 END\)/);
  assert.match(menu, /\(متوقف\)/);
  assert.match(deskViews, /متوقف؛ فقط مشاهده سوابق/);
  assert.doesNotMatch(deskViews, /WHERE d\.code=\? AND o\.unit_type='editorial' AND o\.is_active=1 AND d\.is_active=1/);
});
