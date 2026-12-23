import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { countPublicationWords, validateEditorialLength, AUTO_DRAFT_BANNER, stripInternalDraftNotice } from "../src/editorial-policy.js";
import { isShortAutoDraftBody, draftBodyToHtml } from "../src/drafts.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const smart = readFileSync(new URL("../src/publication-workflows.js", import.meta.url), "utf8");
const words = (n) => Array(n).fill("واژه").join(" ");

test("publication word count is body-only and banner-free on every path", () => {
  assert.equal(countPublicationWords(words(249)), 249);
  assert.equal(countPublicationWords(AUTO_DRAFT_BANNER + "\n\n<p>" + words(249) + "</p>"), 249);
  assert.equal(countPublicationWords(AUTO_DRAFT_BANNER + "\n\n<p>" + words(250) + "</p>"), 250);
  // تیتر و لید حجم بدنه را جبران نمی‌کنند؛ شمارش اعتبارسنجی با دروازه
  // انتشار یکی است.
  const padded = { contentType: "news", title: words(30), lead: words(30), body: words(220) };
  assert.equal(validateEditorialLength(padded).passed, false);
  assert.equal(validateEditorialLength(padded).wordCount, 220);
});

test("label stripping cannot drop a draft below the minimum unnoticed", () => {
  const body = "تحلیل حقوقی: " + words(249) + "\n\n" + words(1);
  assert.equal(countPublicationWords(draftBodyToHtml(body)), 250);
  const short = "تحلیل حقوقی: " + words(248);
  assert.equal(isShortAutoDraftBody(draftBodyToHtml(short)), true);
  assert.equal(isShortAutoDraftBody(""), false);
  assert.equal(isShortAutoDraftBody(AUTO_DRAFT_BANNER + "\n\n<p>" + words(300) + "</p>"), false);
});

test("drafting completes length internally before any draft is saved ready", () => {
  assert.match(drafts, /countPublicationWords\(draftBodyToHtml\(text\(out\.body, bodyCap\)\)\)/);
  assert.match(drafts, /countPublicationWords\(draftBodyToHtml\(body\)\) < formatSpec\.minWords/);
  // نگهبان ذخیره: هیچ فراخوانی persist پیش‌نویس کوتاه ذخیره نمی‌کند.
  assert.match(drafts, /async function persist[\s\S]{0,300}countPublicationWords\(draft\.body\) < persistSpec\.minWords/);
  // دروازه انتشار سرور حداقل قالب را می‌سنجد: خبر ۲۵۰، گزارش تحلیلی ۸۰۰.
  assert.match(index, /const publishMinimum = productionFormat === "analytical_report" \? 800 : 250/);
  assert.match(index, /countPublicationWords\(publicationBody\) < publishMinimum/);
  assert.match(smart, /countEditorialWords\(body\)<250/);
});

test("existing short auto drafts are completed through the full workflow", () => {
  assert.match(drafts, /export async function completeShortAutoDrafts/);
  assert.match(drafts, /ai_draft_created' AND al\.entity_type='article'/);
  assert.match(drafts, /trigger: "short_draft_completion"/);
  assert.match(drafts, /dept_editor_approved_by=NULL/);
  assert.match(drafts, /awaiting_fact_check/);
  assert.match(drafts, /completeShortAutoDrafts\(env, model\)/);
  // متن دستی انسان و خبر منتشرشده دست نمی‌خورد.
  assert.match(drafts, /a\.status IN \('draft','editing'\)/);
});

test("incomplete items show true workflow state with regeneration, never publishable", () => {
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.match(panel, /ناقص — در انتظار تولید مجدد/);
  assert.match(panel, /action:"complete_short_draft"/);
  assert.match(panel, /تولید مجدد/);
  assert.match(drafts, /body\.action==="complete_short_draft"/);
  assert.match(index, /incomplete:!row\.manual_draft&&Boolean\(String\(row\.body/);
  assert.match(index, /article\.incomplete=/);
});

test("internal draft notice is stripped in paragraph form and share actions follow body", () => {
  assert.equal(stripInternalDraftNotice("<p>" + AUTO_DRAFT_BANNER + "</p><p>متن</p>"), "<p>متن</p>");
  const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
  assert.ok(home.indexOf('class="articlebody"') < home.indexOf('class="article-actions"'));
  assert.doesNotMatch(drafts, /BANNER \+ "\\n\\n" \+ draft\.body/);
});
