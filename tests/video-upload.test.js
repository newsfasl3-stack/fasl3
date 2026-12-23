import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { detectVideoMime, parseVideoRange, videoUploadPlan, videoChunkStorageRange, VIDEO_MAX_BYTES, VIDEO_UPLOAD_CHUNK_BYTES, VIDEO_UPLOAD_PARALLEL } from "../src/video-upload.js";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0207_article_videos.sql", import.meta.url), "utf8");

const bytes = (head) => new Uint8Array([...head, ...Array(64).fill(0)]);

test("video format is detected from file content, not extension", () => {
  assert.equal(detectVideoMime(bytes([0, 0, 0, 24, 102, 116, 121, 112, 105, 115, 111, 109])), "video/mp4");
  assert.equal(detectVideoMime(bytes([0, 0, 0, 20, 102, 116, 121, 112, 113, 116, 32, 32])), "video/quicktime");
  assert.equal(detectVideoMime(bytes([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0])), "video/webm");
  assert.equal(detectVideoMime(bytes([255, 216, 255, 224, 0, 0, 0, 0, 0, 0, 0, 0])), null);
});

test("range requests for phone playback parse correctly", () => {
  assert.deepEqual(parseVideoRange("bytes=0-99", 1000), { start: 0, end: 99 });
  assert.deepEqual(parseVideoRange("bytes=900-", 1000), { start: 900, end: 999 });
  assert.deepEqual(parseVideoRange("bytes=-100", 1000), { start: 900, end: 999 });
  assert.deepEqual(parseVideoRange("bytes=1000-", 1000), { unsatisfiable: true });
  assert.equal(parseVideoRange(null, 1000), null);
});

test("panel offers video selection with preview, progress and clear errors", () => {
  assert.ok(panel.includes('video.setAttribute("accept","video/*,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm")'));
  // هر سه مسیر (ثبت دستی/ویرایش خبر، ساخت مقاله، کارت مقاله) accept ویدیویی یکسان دارند تا آیفون انتخاب‌گر فایل پیوست را باز کند، نه گالری عکس
  assert.ok(panel.split("video/*,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm").length - 1 >= 3);
  assert.ok(panel.includes("انتخاب فایل پیوست ویدیو"));
  assert.ok(panel.includes("انتخاب ویدیو از گالری"));
  assert.ok(panel.includes('pick("video/*")'));
  assert.ok(panel.includes("videoAttachField(video)"));
  assert.ok(panel.includes("videoAttachField(mVideo)"));
  assert.ok(panel.includes("videoAttachField(vFile)"));
  
  assert.ok(panel.includes("در حال بارگذاری ویدیو"));
  assert.ok(panel.includes("۳۰۰ مگابایت"));
  assert.ok(panel.includes("حذف ویدیوی خبر"));
  assert.equal(VIDEO_MAX_BYTES, 300 * 1024 * 1024);
});

test("upload endpoint keeps editorial permissions and banned-category gate", () => {
  assert.ok(index.includes("/video$/"));
  assert.ok(index.includes("اجازه بارگذاری ویدیو برای این مطلب را ندارید"));
  assert.ok(index.includes('videoRisk.classification==="blocked"'));
  assert.ok(index.includes("detectVideoMime(bytes)"));
});

test("public article page plays the attached video and worker serves ranges", () => {
  assert.ok(home.includes("article-video"));
  assert.ok(home.includes("playsinline"));
  assert.ok(worker.includes("/media-video/"));
  assert.ok(migration.includes("article_video_chunks"));
  assert.ok(migration.includes("video_url"));
});

test("a 226 MB phone video fits the cap and uploads in resumable chunks", () => {
  const size = 226 * 1024 * 1024;
  assert.ok(size < VIDEO_MAX_BYTES);
  const plan = videoUploadPlan(size);
  assert.equal(plan.chunkBytes, 8 * 1024 * 1024);
  assert.equal(plan.totalChunks, 29);
  assert.equal(plan.chunkLength(28), 2 * 1024 * 1024);
  assert.equal(plan.chunkLength(29), 0);
  // نشست ادامه‌پذیر قدیمی با تکه ۴ مگابایتی با همان اندازه تمام می‌شود.
  const legacy = videoUploadPlan(size, 4 * 1024 * 1024);
  assert.equal(legacy.totalChunks, 57);
  assert.deepEqual(videoChunkStorageRange(1, 4 * 1024 * 1024), { first: 8, count: 8 });
  let sum = 0;
  for (let i = 0; i < plan.totalChunks; i++) sum += plan.chunkLength(i);
  assert.equal(sum, size);
  assert.deepEqual(videoChunkStorageRange(1), { first: 16, count: 16 });
  assert.ok(panel.includes("انتخاب ویدیو از گالری"));
  assert.ok(panel.includes("انتخاب فایل پیوست ویدیو"));
  assert.ok(panel.includes("action=chunk"));
  assert.ok(panel.includes("از همان‌جا ادامه پیدا کند"));
  assert.ok(index.includes('videoAction === "complete"'));
  // سرعت: چهار تکه موازی، درصد واقعی بایت‌های در راه و بدون اسکن اضافه سرور
  assert.equal(VIDEO_UPLOAD_PARALLEL, 4);
  assert.ok(panel.includes("start.parallel"));
  assert.ok(panel.includes("xhr.upload.onprogress"));
  assert.ok(index.includes("parallel:VIDEO_UPLOAD_PARALLEL"));
  assert.ok(!index.includes("return json({ok:true,index,received:"));
  assert.ok(index.includes("article_video_uploads"));
});

test("completed cooperation video is not re-uploaded and complete check stays fast", () => {
  // پرونده فراخوان همکاری: ویدیو کامل رسیده بود ولی انتخاب دوباره همان
  // فایل بارگذاری را از صفر آغاز می‌کرد و پایان بارگذاری با جمع LENGTH
  // همه تکه‌ها در D1 کند و خطادار می‌شد.
  assert.ok(index.includes("already_complete:true"));
  assert.ok(index.includes("ویدیو قبلاً کامل رسیده و به این مطلب وصل است"));
  assert.ok(panel.includes("start.already_complete"));
  assert.ok(!index.includes("SUM(LENGTH(video_data))"));
  assert.ok(index.includes("expectedStored"));
  assert.ok(panel.includes("ویدیوی این پیش‌نویس کامل رسیده و به آن وصل است"));
  assert.ok(panel.includes("بارگذاری ویدیوی این پیش‌نویس نیمه‌کاره است"));
  assert.ok(index.includes("video_upload_stored_chunks"));
  assert.ok(panel.includes("xhr.timeout=240000"));
});
