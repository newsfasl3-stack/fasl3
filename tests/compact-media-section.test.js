import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("photo stays outside; attachment summary compact, details collapsible, limits visible", () => {
  assert.ok(panel.includes('function mediaSection(children)'));
  assert.ok(panel.includes('class:"media-compact attachment-controls"}'));
  assert.ok(panel.includes('"پیوست ویدیو و فایل"'));
  assert.ok(panel.includes('class:"media-chevron"'));
  // فرم خبر: عکس بیرون و همیشه دیده می‌شود؛ ویدیو و فایل پیوست داخل بخش جمع‌شونده
  assert.ok(panel.includes("photoOutside([imageAttachField(image),imagePanel]),mediaSection([videoAttachField(video)"));
  assert.ok(panel.includes('field("انتخاب فایل پیوست",attachment),attachmentStatus,attachmentList]),'));
  assert.ok(!panel.includes('h("h3",{},["پیوست ویدیوی خبر (اختیاری)"])'));
  assert.ok(!panel.includes('h("h3",{},["تصویر خبر"])'));
  assert.ok(!panel.includes("padding:14px;font-size:16px"));
  // گزینه‌های کوچک کنار هم
  assert.ok(panel.includes(".media-actions{display:flex;flex-wrap:wrap;gap:6px}"));
  assert.ok(panel.includes(".media-actions .btn{flex:1 1 44%;min-height:38px"));
  // همه مسیرها سر جایشان‌اند
  for (const label of ["انتخاب عکس", "انتخاب ویدیو از گالری", "انتخاب فایل پیوست ویدیو", "پخش ویدیو از همین پیوند", "آوردن فایل ویدیو از پیوند در پس‌زمینه", "حذف ویدیوی خبر"]) {
    assert.ok(panel.includes(label), label);
  }
  assert.ok(panel.includes('pick("video/*")'));
  assert.ok(panel.includes("۳۰۰ مگابایت"));
  // مسیرهای خواهر: ساخت دستی مقاله و کارت مقاله هم همان بخش را دارند
  assert.ok(panel.includes('photoOutside([imageAttachField(mPhoto,"انتخاب عکس مقاله")]),mediaSection([videoAttachField(mVideo),mVideoImport.node,h("p",{class:"mut"},["فایل پیوست تا ۲۵ مگابایت"])'));
  assert.ok(panel.includes('photoOutside([imageAttachField(photo,"انتخاب عکس مقاله"),photoBtn]),mediaSection([videoAttachField(vFile),cardVideoImport.node,vBtn,vStatus,fileAttachmentControls(a.id)])'));
  // پیوند ویدیو داخل بخش جمع‌شونده درج می‌شود؛ عکس بیرون است و تمرکز روی آن اسکرول می‌کند
  assert.ok(panel.includes("videoPanel.parentNode.insertBefore(videoImport.node,videoPanel.nextSibling)"));
  assert.ok(panel.includes('image.closest("details.media-compact")'));
});

test("attachment section compact and no duplicate function name", () => {
  assert.ok(!panel.includes("function attachmentControls("));
  assert.ok(panel.includes("function itemAttachmentControls(opts)"));
  assert.ok(panel.includes("function fileAttachmentControls(articleId)"));
  assert.ok(panel.includes("ویدیو تا ۳۰۰ مگابایت • فایل تا ۲۵ مگابایت"));
  assert.ok(panel.includes("file-attachment-compact"));
  assert.ok(!panel.includes('h("h3",{},["فایل پیوست (اختیاری)"])'));
});
