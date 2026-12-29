import test from "node:test";
import assert from "node:assert/strict";
import { renderArticle, dedupeLeadFromBodyHtml, isDuplicateVideoCaption } from "../src/home.js";

function mockEnv(article) {
  return { DB: { prepare: (sql) => ({ bind: () => ({
    first: async () => sql.includes("FROM articles a") ? article : sql.includes("view_count") ? { view_count: 5 } : null,
    all: async () => ({ results: [] }),
    run: async () => ({}),
  }) }) } };
}

const lead = "به گزارش فصل سوم، سند ملی بیماری‌های نادر پس از تصویب در شورای عالی سلامت و امنیت غذایی و هیئت دولت ابلاغ شده و برای حدود بیست وزارتخانه و سازمان تکلیف تعیین کرده است، اما مسئولان بنیاد بیماری‌های نادر می‌گویند اجرای کامل آن هنوز محقق نشده است.";
const second = "مهدی نوروزی در نشست خبری اطلس بیماری‌های نادر گفت شمار مبتلایان کشور سه تا پنج میلیون نفر برآورد می‌شود.";

test("لید تکراری از آغاز بدنه حذف می‌شود و پاراگراف بعدی می‌ماند", () => {
  const html = dedupeLeadFromBodyHtml(`<p>${lead}</p><p>${second}</p>`, lead);
  assert.equal(html, `<p>${second}</p>`);
});

test("تفاوت نشانه‌گذاری و نیم‌فاصله مانع حذف تکرار نمی‌شود", () => {
  const variant = lead.replace(/‌/g, " ").replace(/،/g, ",");
  const html = dedupeLeadFromBodyHtml(`<p>${variant}</p><p>${second}</p>`, lead);
  assert.equal(html, `<p>${second}</p>`);
});

test("پاراگراف نخست متفاوت دست نخورده می‌ماند", () => {
  const html = `<p>${second}</p><p>${lead}</p>`;
  assert.equal(dedupeLeadFromBodyHtml(html, lead), html);
});

test("زیرنویس ویدیو که متن کامل خبر است تکراری شناخته می‌شود", () => {
  const article = { lead, body: `<p>${lead}</p><p>${second}</p>`, video_caption: `${lead} ${second}` };
  assert.equal(isDuplicateVideoCaption(article), true);
  assert.equal(isDuplicateVideoCaption({ ...article, video_caption: "گفت‌وگو با وکیل دادگستری" }), false);
});

test("صفحه خبر لید را فقط یک بار در متن دیدنی نشان می‌دهد", async () => {
  const article = {
    id: "t1", desk_id: "rights", title: "خبر آزمایشی", slug: "test-lead",
    lead, body: `<p>${lead}</p><p>${second}</p>`,
    image_url: "/cover-test.jpg", image_alt: "جلد",
    video_url: "https://faslesevom.ir/media-video/a.mp4", video_mime: "video/mp4",
    video_caption: `${lead} ${second}`,
    published_at: "2026-12-29T08:30:00Z", desk_code: "rights", desk_title: "حقوق شهروندی",
  };
  const html = await (await renderArticle({ url: "https://faslesevom.ir/news/test-lead", method: "GET" }, mockEnv(article), "test-lead")).text();
  const visible = (html.match(/<article class="article"[\s\S]*?<\/article>/) || [""])[0];
  assert.equal(visible.split("به گزارش فصل سوم، سند ملی").length - 1, 1);
  assert.match(visible, /مهدی نوروزی در نشست خبری/);
  assert.doesNotMatch(visible, /<figcaption>/);
});
