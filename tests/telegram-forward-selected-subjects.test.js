// Covers the shared stage-one starter and its atomic handoff to the existing draft runner.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const selection = readFileSync(new URL("../src/subject-selection.js", import.meta.url), "utf8");
const otherDeskMigration = readFileSync(new URL("../migrations/0050_other_editorial_desk.sql", import.meta.url), "utf8");

test("panel and Telegram use the same subject-selection entry point", () => {
  assert.match(panel, /function radarView\(/);
  assert.match(panel, /function automaticWorkflowView\(/);
  assert.equal((panel.match(/\/api\/radar\/items\//g) || []).length > 0, true);
  assert.match(panel, /\/select",\"POST\"/);
  assert.match(radar, /import \{ startRadarSubjectSelection, beginRadarSubjectDrafting \} from "\.\/subject-selection\.js"/);
  assert.match(radar, /startRadarSubjectSelection\(env,\{/);
  assert.match(radar, /selectedFrom:"panel"/);
  assert.match(radar, /selectedFrom:"telegram"/);
  assert.match(radar, /tgStartAutomaticDrafting\(env,cid,p\[1\],ctx\)/);
  assert.match(worker, /telegramWebhook\(request, env, ctx\)/);
});

test("shared starter records stage one, origin, timestamp, and active editorial desk", () => {
  assert.match(selection, /export async function startRadarSubjectSelection/);
  assert.match(selection, /selection_stage:\s*ARTICLE_WORKFLOW_STAGES\.SELECT_SUBJECT/);
  assert.match(selection, /selection_status:\s*ARTICLE_WORKFLOW_STATUS\.SELECTED/);
  assert.match(selection, /selected_from:\s*selectedFrom/);
  assert.match(selection, /selected_at:\s*selectedAt/);
  assert.match(selection, /'selected','انتخاب سوژه'/);
  assert.match(selection, /const DESK_CODES = Object\.freeze/);
  assert.match(selection, /other:\s*"other"/);
  assert.match(radar, /tgIsPrivateChatId\(chatId\)/);
  assert.match(selection, /priorReview\?\.classification === "blocked" \|\| priorReview\?\.status === "rejected"/);
  assert.match(selection, /item\.ai_desk_code === "international"/);
  assert.match(otherDeskMigration, /desk-other.*other.*سایر/);
  assert.match(otherDeskMigration, /org-dept-other.*department-other.*دپارتمان سایر/);
  assert.match(drafts, /item\.review_status === "manager_review" \|\| item\.review_classification === "manager_review"/);
});

test("selection and stage handoff are idempotent under repeated callbacks", () => {
  assert.match(selection, /AND NOT EXISTS \(SELECT 1 FROM story_ideas WHERE id=\?\)/);
  assert.match(selection, /AND NOT EXISTS \(SELECT 1 FROM publication_workflows WHERE radar_item_id=\? AND mode='automatic'\)/);
  assert.match(selection, /export async function beginRadarSubjectDrafting/);
  assert.match(selection, /AND status=\? AND updated_at=\?/);
  assert.match(selection, /selection_status','drafting'/);
  assert.match(selection, /restartable/);
  // کلیک دوم روی گردش selected/failed/image_blocked همان گردش را ادامه
  // می‌دهد؛ مسدود سیاستی و رد راستی‌آزمایی هرگز دوباره شروع نمی‌شود.
  assert.match(selection, /const retryable = refreshedWorkflow\.status === ARTICLE_WORKFLOW_STATUS\.SELECTED/);
  assert.match(selection, /\["blocked", "failed", "image_blocked"\]\.includes\(refreshedWorkflow\.status\)/);
  assert.match(selection, /!\[\"EDITORIAL_POLICY_BLOCKED\", \"FACT_CHECK_CONTRADICTED\", \"FACT_CHECK_NO_CLAIMS\"\]\.includes\(refreshedInput\.stop_code\)/);
  assert.match(selection, /shouldStartDraft: informational \? false : \(workflowCreated \|\| retryable\)/);
  assert.match(radar, /beginRadarSubjectDrafting\(env,\{workflowId:workflow\.id,radarItemId:itemId\}\)/);
  assert.match(radar, /runDrafts\(env,\{radarItemId:itemId,workflowId:workflow\.id,suppressTelegramNotificationForRadarItemId:itemId\}\)/);
  assert.match(drafts, /beginRadarSubjectDrafting\(env,\{workflowId,radarItemId\}\)/);
  assert.match(drafts, /NOT EXISTS \(SELECT 1 FROM articles a WHERE a\.story_idea_id=i\.story_idea_id\)/);
});

test("Telegram starts drafting only after the shared selection has succeeded", () => {
  const start = radar.indexOf("async function tgForwardSelectedItem");
  const end = radar.indexOf("function tgStartAutomaticDrafting", start);
  const forward = radar.slice(start, end);
  assert.match(forward, /startRadarSubjectSelection\(env,/);
  assert.match(forward, /shouldStartDraft:result\.shouldStartDraft === true \|\| result\.created === true/);
  assert.match(radar, /if\(selection\?\.shouldStartDraft\)tgStartAutomaticDrafting/);
  const takeStart = radar.indexOf('if(p[0]==="take"||p[0]==="takeauto")');
  const takeEnd = radar.indexOf('}else await tgSend', takeStart);
  assert.ok(takeStart >= 0 && takeEnd > takeStart);
  assert.doesNotMatch(radar.slice(takeStart, takeEnd), /UPDATE radar_items SET status='reviewing'/);
  assert.doesNotMatch(radar.slice(radar.indexOf("async function tgShowFlow"), radar.indexOf("export async function setupTelegramBot")), /callback_data:"forward:"\+item\.id/);
});

test("plain Telegram take is draft-only and auto-publish needs the explicit second button", () => {
  assert.match(radar, /برداشتن \+ انتشار خودکار پس از کنترل‌ها/);
  assert.match(radar, /callback_data:"takeauto:"\+item\.id/);
  assert.match(radar, /این انتخاب فقط پیش‌نویس می‌سازد و مجوز انتشار خودکار ثبت نمی‌کند/);
  assert.match(selection, /const autoPublish = explicitAutoPermission \? suppliedInput\.auto_publish === true : false;/);
  assert.doesNotMatch(selection, /selectedFrom === "telegram" && channel === "telegram";/);
  assert.match(radar, /const recordedAction=p\[0\]==="skip"\?"skip":"take";/);
  assert.match(radar, /تأیید نهایی یا اصلاح توسط دبیر دپارتمان/);
  assert.match(radar, /panel\/articles\//);
});

test("the shared starter uses the four editorial stages and advances only once to stage two", () => {
  assert.match(selection, /const INITIAL_STEPS = Object\.freeze\(\[\s*"انتخاب سوژه",\s*"تولید متن و پیوست تصویر",\s*"ویرایش خبر",\s*"انتشار"/);
  assert.match(selection, /'selected','انتخاب سوژه',25/);
  assert.match(selection, /current_step='تولید متن و پیوست تصویر',progress=50/);
  assert.match(selection, /WHERE id=\? AND radar_item_id=\? AND mode='automatic' AND status=\? AND updated_at=\?/);
  assert.doesNotMatch(selection, /"desk_editor"/);
});
