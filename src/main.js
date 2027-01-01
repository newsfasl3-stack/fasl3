import base, { runScheduledEditorialCycle, cleanupStaleSubjects } from "./worker.js";
import { runScheduledArticlePublication } from "./index.js";
import { draftsFetch, processQueuedRegenerates, recoverStaleAutomaticWorkflows, resumeImageBlockedArticle, resumeStoppedAutomaticWorkflows } from "./drafts.js";
import { runImagePlan, imagesFetch } from "./images.js";
import { runSmartPublicationMonitor } from "./publication-workflows.js";
import { sendPendingPublishedArticlesToTelegram, processTelegramDeletionRequests } from "./telegram-publication.js";
import { auditCleanStaleApprovedAndWatchdog, releaseStuckProcessingWorkflows } from "./workflow-watchdog.js";
import { syncSourceBank } from "./source-bank.js";
import { httpsRedirect, withSecurityHeaders } from "./security.js";
import { ensureTelegramWebhook } from "./radar.js";
import { manusVideoFetch } from "./manus-video.js";
import { manusAudioFetch } from "./audio.js";
import { processPendingVideoImports } from "./video-import.js";

// خبرهای تازه منتشرشده (از جمله انتشار با مهاجرت پایگاه داده که ارسال
// خودکار پنل را دور می‌زند) باید بدون اقدام دستی به تلگرام برسند؛ فقط
// ارسال‌نشده‌های هفت روز اخیر، دسته‌ای محدود و با فاصله، و شکست آن
// نباید چرخه تحریریه یا سایت را مختل کند.
async function sendFreshPublishedToTelegram(env) {
  try {
    const result = await sendPendingPublishedArticlesToTelegram(env, { limit: 5, sinceDays: 7 });
    if (result.selected) console.log("ارسال خبرهای تازه منتشرشده به تلگرام:", JSON.stringify(result));
  } catch (error) {
    console.error("ارسال خودکار خبرهای منتشرشده به تلگرام ناموفق بود؛ چرخه تحریریه ادامه می‌یابد:", error);
  }
}

async function recordDailyTechnicalRecoverySnapshot(env, scheduledTime) {
  try {
    const instant = new Date(scheduledTime || Date.now());
    const day = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(instant);
    const exists = await env.DB.prepare("SELECT id FROM technical_config_snapshots WHERE category='ai_provider_settings' AND source='daily-snapshot' AND substr(datetime(created_at,'+3 hours','+30 minutes'),1,10)=? LIMIT 1").bind(day).first();
    if (exists) return {created:false,day};
    const current = await env.DB.prepare("SELECT gemini_enabled,claude_enabled,groq_enabled FROM ai_provider_settings WHERE id=1").first();
    if (!current) return {created:false,day,reason:"settings-not-initialized"};
    await env.DB.prepare("INSERT INTO technical_config_snapshots (id,category,config_json,source,created_at,created_by) VALUES (?,?,?,?,?,?)")
      .bind(crypto.randomUUID(),"ai_provider_settings",JSON.stringify({gemini_enabled:Number(current.gemini_enabled)===1,claude_enabled:Number(current.claude_enabled)===1,groq_enabled:Number(current.groq_enabled)===1}),"daily-snapshot",instant.toISOString(),"system").run();
    return {created:true,day};
  } catch (error) {
    console.error("Daily technical recovery snapshot failed",String(error?.message || error).slice(0,200));
    return {created:false,error:String(error?.message || error).slice(0,200)};
  }
}

export default {
  async fetch(request, env, ctx) {
    const redirect = httpsRedirect(request);
    if (redirect) return withSecurityHeaders(redirect, request);
    const { pathname } = new URL(request.url);
    if (pathname === "/panel/video" || pathname === "/api/video/jobs" || pathname.startsWith("/api/video/jobs/")) return withSecurityHeaders(await manusVideoFetch(request, env, ctx), request);
    if (pathname === "/panel/audio" || pathname === "/api/audio/jobs" || pathname.startsWith("/api/audio/jobs/")) return withSecurityHeaders(await manusAudioFetch(request, env, ctx), request);
    if (pathname === "/api/drafts/run" || pathname === "/api/radar/drafts/run") return withSecurityHeaders(await draftsFetch(request, env, ctx), request);
    if (pathname === "/api/articles/images/auto") return withSecurityHeaders(await imagesFetch(request, env, { onImageAttached: (e, article) => resumeImageBlockedArticle(e, article.id), onBlocked: (e, article) => resumeImageBlockedArticle(e, article.id) }), request);
    return withSecurityHeaders(await base.fetch(request, env, ctx), request);
  },
  async scheduled(controller, env, ctx) {
    await recordDailyTechnicalRecoverySnapshot(env, controller.scheduledTime);
    // نگهبان دقیقه‌ای تولید: اجرای پس‌زمینه پنل (waitUntil) ممکن است پیش از
    // پایان تدوین قطع شود؛ گردش قطع‌شده حداکثر ظرف حدود سه دقیقه یا کامل
    // می‌شود یا با علت روشن روی کارت می‌نشیند، نه اینکه «در حال ساخت» بماند.
    if (controller.cron === "* * * * *") {
      try { await processQueuedRegenerates(env, env.GEMINI_MODEL || "gemini-3.6-flash"); } catch (e) { console.error("Minute regenerate recovery failed", e); }
      try { await recoverStaleAutomaticWorkflows(env, { limit: 2 }); } catch (e) { console.error("Minute stale recovery failed", e); }
      try { await resumeStoppedAutomaticWorkflows(env, { limit: 1 }); } catch (e) { console.error("Minute stopped resume failed", e); }
      // آوردن ویدیو از پیوند در پس‌زمینه: هر دقیقه یک گام ۳۲ مگابایتی
      // از هر آوردن در صف گرفته می‌شود تا دبیر روی صفحه نماند.
      try { await processPendingVideoImports(env, { limit: 2 }); } catch (e) { console.error("Minute video import failed", e); }
      try { await releaseStuckProcessingWorkflows(env, { limit: 20 }); } catch (e) { console.error("Minute stuck workflow release failed", e); }
      return;
    }
    // رادار مستقل هر ساعت اجرا می‌شود؛ تدوین خودکار فقط در چرخه سه‌ساعته می‌ماند.
    // این تفکیک تازگی سوژه‌ها را بالا می‌برد، بدون سه‌برابر کردن دفعات خبرنویسی.
    if (controller.cron === "0 * * * *") {
      try { await ensureTelegramWebhook(env); } catch (error) { console.error("Telegram webhook ensure failed", error); }
      try {
        const result = await runScheduledEditorialCycle(controller, env, { radar: true, drafts: false });
        console.log("چرخه ساعتی رادار:", JSON.stringify(result));
      } catch (error) { console.error("Hourly radar cycle failed", error); }
      // برنامه تصویر نیز ساعتی می‌ماند؛ جداسازی رادار نباید نوبت تولید تصویر را سه‌ساعته کند.
      try {
        const images = await runImagePlan(env, { onImageAttached: (e, article) => resumeImageBlockedArticle(e, article.id), onBlocked: (e, article) => resumeImageBlockedArticle(e, article.id) });
        console.log("تصویر خبرها:", JSON.stringify(images));
      } catch (error) { console.error("Hourly image plan failed", error); }
      return;
    }
    // پاک‌سازی ۴۸ ساعته سوژه‌ها پیش از هر مرحله شبکه‌ای یا سنگین اجرا
    // می‌شود: در چرخه‌های ۱۸:۰۰ و ۱۸:۱۵ تهران ۷ دی ۱۴۰۵، وقتی پاک‌سازی
    // پس از تلگرام و بانک منابع بود، شمار پرونده‌های کهنه هیچ تغییری
    // نکرد؛ یعنی اجرا یا به آن نمی‌رسید یا خطایش فقط در کنسول می‌ماند.
    // نتیجه یا خطای هر اجرا در حسابرسی ثبت می‌شود تا رسیدن و اثرش
    // با عدد قابل اثبات باشد، نه با حدس.
    try {
      const cleaned = await cleanupStaleSubjects(env);
      console.log("پاک‌سازی ۴۸ ساعته سوژه‌ها:", JSON.stringify(cleaned));
      try {
        await env.DB.prepare("INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,NULL,'subject_cleanup_48h_run','story_idea',NULL,?)")
          .bind("subject-cleanup-run-" + controller.scheduledTime, JSON.stringify({ cron: controller.cron, ...cleaned })).run();
      } catch (auditError) { console.error("Subject cleanup audit failed", auditError); }
    } catch (error) {
      console.error("48-hour subject cleanup failed", error);
      try {
        await env.DB.prepare("INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,NULL,'subject_cleanup_48h_failed','story_idea',NULL,?)")
          .bind("subject-cleanup-failed-" + controller.scheduledTime, JSON.stringify({ cron: controller.cron, error: String(error?.message || error).slice(0, 500) })).run();
      } catch (auditError) { console.error("Subject cleanup failure audit failed", auditError); }
    }
    // ارسال تلگرام پس از پاک‌سازی سبک SQLی اجرا می‌شود و نباید پشت
    // مرحله‌های سنگین هوش مصنوعی بماند یا با پایان مهلت اجرا از دست برود.
    try {
      const deletions = await processTelegramDeletionRequests(env);
      if (deletions.processed) console.log("حذف پست‌های تلگرام:", JSON.stringify(deletions));
    } catch (error) { console.error("Telegram deletion requests failed", error); }
    await sendFreshPublishedToTelegram(env);
    // بانک منابع هر روز (در هر چرخه زمان‌بندی‌شده) از منابع خبرهای
    // تولیدشده و رادار تکمیل می‌شود؛ فقط نام و صفحه اصلی، بی‌تکرار.
    try { const bank = await syncSourceBank(env); console.log("بانک منابع:", JSON.stringify(bank)); }
    catch (error) { console.error("Source bank sync failed", error); }
    if (controller.cron === "*/15 * * * *") {
      // نگهبان ضدتوقف: سوژه تأییدشده کهنه‌تر از ۴۸ ساعت از صف‌ها
      // کنار می‌رود و انتظار بی‌علت علامت می‌خورد؛ پیش از بازیابی.
      try {
        const watchdog = await auditCleanStaleApprovedAndWatchdog(env);
        if (watchdog.stale_cleaned || watchdog.watchdog_flagged || watchdog.waiting_named || watchdog.sensitive_released) console.log("نگهبان ورک‌فلو:", JSON.stringify(watchdog));
      } catch (error) { console.error("Workflow watchdog failed", error); }
      // بازیابی گردش تولیدی که ضربانش قطع شده، پیش از نجات تصویر اجرا
      // می‌شود تا گردش قطع‌شده در مرحله تصویر هم در همان چرخه کامل شود.
      try {
        const resumed = await resumeStoppedAutomaticWorkflows(env, { limit: 2 });
        if (resumed.checked) console.log("ازسرگیری خودکار گردش‌های متوقف غیرسیاستی:", JSON.stringify(resumed));
      } catch (error) { console.error("Stopped workflow auto-resume failed", error); }
      try {
        const recovered = await recoverStaleAutomaticWorkflows(env, { limit: 4 });
        if (recovered.checked) console.log("بازیابی گردش‌های متوقف تولید:", JSON.stringify(recovered));
      } catch (error) { console.error("Stale workflow recovery failed", error); }
      // نجات تصویر هر ۱۵ دقیقه و پیش از انتشار زمان‌بندی‌شده اجرا می‌شود تا
      // خبر image_blocked حداکثر یک چرخه منتظر بماند، نه تا کرون ساعتی.
      try {
        const images = await runImagePlan(env, { onlyBlocked: true, limit: 3, onImageAttached: (e, article) => resumeImageBlockedArticle(e, article.id), onBlocked: (e, article) => resumeImageBlockedArticle(e, article.id) });
        if (images.pending) console.log("نجات تصویر خبرهای متوقف:", JSON.stringify(images));
      } catch (error) { console.error("Image-blocked rescue failed", error); }
      try { const result = await runSmartPublicationMonitor(env); console.log("پایش انتشار هوشمند:", JSON.stringify(result)); }
      catch (error) { console.error("Smart publication monitoring failed", error); }
      try { const result = await runScheduledArticlePublication(env); console.log("انتشار زمان‌بندی‌شده خبرها:", JSON.stringify(result)); }
      catch (error) { console.error("Scheduled article publication failed", error); }
      return;
    }
    // چرخه تحریریه به‌ترتیب و پشت سر هم اجرا می‌شود: رادار → پیش‌نویس → پاک‌سازی،
    // بعد تصویر. فراخوانی مضاعف runDrafts حذف شد؛ پیش‌تر runDrafts هم داخل
    // چرخه پایه و هم جداگانه و هم‌زمان با آن اجرا می‌شد.
    try { await ensureTelegramWebhook(env); } catch (error) { console.error("Telegram webhook ensure failed", error); }
    try {
      const watchdog = await auditCleanStaleApprovedAndWatchdog(env);
      if (watchdog.stale_cleaned || watchdog.watchdog_flagged || watchdog.waiting_named || watchdog.sensitive_released) console.log("نگهبان ورک‌فلو:", JSON.stringify(watchdog));
    } catch (error) { console.error("Workflow watchdog failed", error); }
    try {
      await runScheduledEditorialCycle(controller, env, { radar: false, drafts: true });
    } catch (error) {
      console.error("Scheduled editorial job failed", error);
    }
  }
};
