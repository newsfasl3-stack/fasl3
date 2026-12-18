import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const publication = readFileSync(new URL("../src/telegram-publication.js", import.meta.url), "utf8");
const wrangler = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");

test("editorial summary and subjects are never auto-sent to channel destinations", () => {
  assert.doesNotMatch(radar, /خلاصه تحریریه فصل سوم\\nبخش:/);
  assert.doesNotMatch(radar, /سوژه پیشنهادی فصل سوم/);
  assert.doesNotMatch(radar, /telegram_digest_sent_at=\?/);
  assert.match(radar, /async function sendTelegramAlerts\(env\) \{\s*return \{enabled:false,sent:0,errors:0,disabled:true/);
  assert.match(radar, /export async function sendTelegramDigest\(env\) \{[\s\S]*?disabled:true/);
  assert.doesNotMatch(worker, /sendTelegramDigest/);
  assert.doesNotMatch(wrangler, /0 5 \* \* \*/);
});

test("subjects are shown only from the سوژه menu in an authorized private chat", () => {
  assert.match(radar, /\{text:"🆕 سوژه"\}/);
  assert.match(radar, /menuText==="🆕 سوژه"\|\|menuText==="سوژه"/);
  assert.match(radar, /خلاصه تحریریه — سوژه‌ها/);
  assert.match(radar, /if\(ch\.type!=="private"\)/);
  assert.match(radar, /non_private_ignored/);
  assert.match(radar, /function tgIsPrivateChatId\(chatId\)\{return Number\(chatId\)>0\}/);
  // authorized gate still runs before command handling
  assert.ok(radar.indexOf("دروازه دسترسی") < radar.indexOf('menuText==="🆕 سوژه"'));
  // taking a subject also only from the user's own private chat
  assert.match(radar, /String\(chatId\)!==String\(telegramUser\?\.id/);
  // follow-up editorial notifications never go to a group/channel chat id
  assert.match(radar, /tgIsPrivateChatId\(selected\?\.chat_id\)/);
  assert.match(drafts, /Number\(selection\?\.chat_id\) > 0/);
});

test("published news sending to channel destinations stays separate and intact", () => {
  assert.match(publication, /desk_telegram_channels WHERE desk_id=\? AND is_active=1/);
  assert.match(publication, /خبر منتشرشده \| فصل سوم/);
  assert.match(panel, /مقصدهای زیر فقط برای خبر منتشرشده‌اند/);
});
