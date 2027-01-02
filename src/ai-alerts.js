// هشدار سقف هزینه و سهمیه مسیرهای هوش مصنوعی (دستور شهرام، ۷ دی ۱۴۰۵):
// «باید هشدار بده و ایمیل بفرسته تو این وضعیت.» سقف ۲۰ دلاری FableAI
// بامداد ۲۵ دسامبر پر شد و سه روز هیچ‌کس نفهمید تا تولید صفر واژه شد.
// از این پس هر خطای سقف/سهمیه (۴۰۳ سقف هزینه، ۴۲۹ سهمیه) هم بنر
// هشدار در پیشخوان مدیر می‌سازد و هم یک ایمیل برای هر حادثه در هر
// شبانه‌روز می‌فرستد؛ تکرار خطا فقط شمارنده حادثه را بالا می‌برد.
import { sendResendEmail } from "./email.js";

const clean = (value, max = 500) => String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
export const AI_ALERT_RECIPIENT = "mokhtari.sh@gmail.com";
const PROVIDER_LABELS = {
  fableai: "FableAI (مدل‌های Claude)",
  gemini: "Gemini",
  groq: "Groq",
  qwen: "Qwen (Alibaba Cloud Model Studio)",
  mistral: "Mistral (رایگان)",
  openrouter: "OpenRouter (مدل رایگان)",
  cloudflare: "Cloudflare Workers AI",
  manus: "Manus"
};
// پنجره «جاری» هر حادثه: خطای دقیقه‌ای اصلاً هشدار سقف نیست و فقط
// برای خنک‌سازی کوتاه در جدول می‌ماند. FableAI فقط انتخاب دستی است،
// پس حادثه‌اش فقط در همان ساعت خنک‌سازی هشدار جاری است و بعد از آن
// نباید روزهای بعد روی پیشخوان بماند. سهمیه مسیرهای خودکار تا ۲۴
// ساعت جاری شمرده می‌شود؛ حادثه کهنه‌تر از پنجره، حادثه تازه است و
// شمارنده‌اش از یک شروع می‌شود، نه ادامه شمار قدیمی.
const ALERT_CURRENT_WINDOW_MS = { rate_minute: 0, fableai: 3600 * 1000, default: 24 * 3600 * 1000 };
function alertCurrentWindowMs(provider, kind) {
  if (kind === "rate_minute") return ALERT_CURRENT_WINDOW_MS.rate_minute;
  return ALERT_CURRENT_WINDOW_MS[provider] || ALERT_CURRENT_WINDOW_MS.default;
}
export function isCurrentAiAlert(row, nowMs = Date.now()) {
  if (!row || row.kind === "rate_minute" || row.email_status === "suppressed_rate_minute") return false;
  const last = new Date(row.last_seen_at || "").getTime();
  return Number.isFinite(last) && last > 0 && nowMs - last <= alertCurrentWindowMs(row.provider, row.kind);
}
const TASK_LABELS = {
  writing: "خبرنویسی",
  analysis: "گزارش تحلیلی",
  vision: "بررسی بصری تصویر",
  image: "تولید تصویر",
  default: "رادار و کار سبک"
};

// محدودیت دقیقه‌ای (OTPM/ITPM/TPM/RPM) سهمیه روزانه نیست: چند ثانیه بعد
// برمی‌گردد، پس خنک‌سازی کوتاه دارد و ایمیل هشدار نمی‌سازد؛ حادثه
// ۸ دی Groq با OTPM هزار توکن و بازگشت ۱۴٫۵۸ ثانیه‌ای یک ساعت مسیر
// را بست و ایمیل فرستاد.
export function isPerMinuteRateLimit(error) {
  const message = String(error?.message || error || "");
  if (/per day|daily|tokens per day|requests per day|\bTPD\b|\bRPD\b/i.test(message)) return false;
  return /per minute|\bOTPM\b|\bITPM\b|\bTPM\b|\bRPM\b|try again in [\d.]+\s*s\b/i.test(message);
}

export function classifyAiCapError(error) {
  const message = String(error?.message || error || "");
  if (/spend limit|spending limit|quota|rate.?limit|resource_exhausted|insufficient.*(credit|balance|quota)|billing/i.test(message)) return true;
  if (/\b429\b/.test(message)) return true;
  if (/\b403\b/.test(message) && /limit|cap|quota|credit|balance|spend/i.test(message)) return true;
  return false;
}

function tehranTime(iso) {
  try {
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      calendar: "persian", timeZone: "Asia/Tehran", dateStyle: "long", timeStyle: "short"
    }).format(new Date(iso));
  } catch { return iso; }
}

export function buildAiCapAlertEmail({ provider, kind, task, error, fallbackState, firstSeenAt, errorCount, estimatedCostUsd, capUsd }) {
  const label = PROVIDER_LABELS[provider] || provider;
  const threshold = kind === "threshold";
  const subject = threshold
    ? "هشدار فصل سوم: مصرف " + label + " به آستانه سقف نزدیک شد"
    : "هشدار فصل سوم: مسیر " + label + " به سقف هزینه/سهمیه خورد";
  const lines = [
    "شهرام گرامی،",
    "",
    threshold
      ? "مصرف برآوردی مسیر " + label + " از ۸۰ درصد سقف تنظیم‌شده گذشته است."
      : "مسیر هوش مصنوعی " + label + " به سقف هزینه یا سهمیه خورده و پاسخ نمی‌دهد.",
    "",
    "زمان نخستین خطا: " + tehranTime(firstSeenAt) + " (تهران)",
    "کار درگیر: " + (TASK_LABELS[task] || task || "نامشخص"),
    "شمار خطاهای این حادثه تا کنون: " + errorCount,
    "وضعیت جایگزین: " + (fallbackState || "نامشخص"),
    estimatedCostUsd != null ? "مصرف برآوردی ثبت‌شده در پنل: " + Number(estimatedCostUsd).toFixed(2) + " دلار" + (capUsd ? " از سقف " + capUsd + " دلار" : "") : "",
    "متن خطا: " + clean(error, 350),
    "",
    "تا وقتی این مسیر برنگردد، تولید و امتیازدهی با مسیر جایگزین ادامه دارد و بنر هشدار در پیشخوان پنل دیده می‌شود. برای رفع، سقف یا سهمیه همین مسیر را در حساب ارائه‌دهنده بررسی کنید.",
    "",
    "پایگاه خبری فصل سوم — https://faslesevom.ir/panel"
  ].filter((line) => line !== "");
  const text = lines.join("\n");
  const html = "<div dir=\"rtl\" lang=\"fa\" style=\"font-family:Tahoma,Arial,sans-serif;line-height:2;color:#17263d;max-width:560px;margin:0 auto;padding:24px\">"
    + "<h1 style=\"font-size:19px;color:#b3261e\">هشدار سقف هوش مصنوعی فصل سوم</h1>"
    + lines.slice(2).map((line) => "<p>" + line.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</p>").join("")
    + "</div>";
  return { subject, text, html };
}

function tehranDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(date);
}

// تصاحب اتمیک ایمیل امروز این مسیر و نوع هشدار، جدا از ردیف بنر:
// ردیف بنر با موفقیت مسیر پاک می‌شود، ولی حافظه ایمیل در
// ai_alert_email_claims می‌ماند تا چرخه موفقیت و هشدار آستانه دوباره
// ایمیل نسازد. فقط برنده تصاحب ایمیل می‌فرستد؛ فراخوان‌های هم‌زمان
// بازنده‌اند. ایمیل ناموفق حداکثر ساعتی یک بار دوباره تصاحب می‌شود.
// هر خطای تصاحب یعنی نفرستادن (بسته)، نه ارسال بدون حذف تکرار.
async function claimAlertEmail(env, provider, kind, now) {
  const day = tehranDay(new Date(now));
  const insert = await env.DB.prepare(
    "INSERT INTO ai_alert_email_claims (provider,kind,claim_day,claimed_at,email_status) VALUES (?,?,?,?,'pending') ON CONFLICT(provider,kind,claim_day) DO NOTHING"
  ).bind(provider, kind, day, now).run();
  if (Number(insert?.meta?.changes || 0) > 0) return { claimed: true, day, priorSentAt: null };
  const retryAfter = new Date(new Date(now).getTime() - 3600 * 1000).toISOString();
  const retry = await env.DB.prepare(
    "UPDATE ai_alert_email_claims SET claimed_at=?,email_status='pending' WHERE provider=? AND kind=? AND claim_day=? AND email_sent_at IS NULL AND email_status NOT IN ('sent','pending') AND claimed_at<?"
  ).bind(now, provider, kind, day, retryAfter).run();
  if (Number(retry?.meta?.changes || 0) > 0) return { claimed: true, day, priorSentAt: null };
  const prior = await env.DB.prepare(
    "SELECT email_sent_at,email_status FROM ai_alert_email_claims WHERE provider=? AND kind=? AND claim_day=?"
  ).bind(provider, kind, day).first();
  return { claimed: false, day, priorSentAt: prior?.email_sent_at || null, priorStatus: prior?.email_status || "throttled" };
}

// ثبت حادثه و ارسال ایمیل با حذف تکرار: برای هر مسیر و نوع هشدار در هر
// روز تهران حداکثر یک ایمیل، حتی اگر موفقیت مسیر بنر را پاک کند و
// هشدار از صفر ثبت شود و حتی زیر فراخوان‌های هم‌زمان؛ خطاهای بعدی فقط
// شمارنده و زمان آخرین خطا را تازه می‌کنند. هرگز خطا به مسیر تولید
// پرتاب نمی‌شود.
export async function recordAiCapAlert(env, { provider, kind = "cap", task, error, fallbackState, estimatedCostUsd = null, capUsd = null, suppressEmail = false }, fetchImpl = fetch) {
  if (!env?.DB?.prepare || !provider) return { recorded: false, emailed: false };
  try {
    const now = new Date().toISOString();
    const existing = await env.DB.prepare(
      "SELECT provider,kind,first_seen_at,last_seen_at,error_count,email_sent_at,email_status FROM ai_provider_alerts WHERE provider=?"
    ).bind(provider).first();
    const existingLast = existing ? new Date(existing.last_seen_at || "").getTime() : 0;
    const sameIncident = existing && existing.kind === kind && Number.isFinite(existingLast)
      && Date.now() - existingLast <= Math.max(alertCurrentWindowMs(provider, kind), kind === "rate_minute" ? 70 * 1000 : 0);
    const firstSeenAt = sameIncident ? existing.first_seen_at : now;
    const errorCount = sameIncident ? Number(existing.error_count || 0) + 1 : 1;
    let emailStatus = "throttled";
    let emailed = false;
    let emailSentAt = null;
    let claim = null;
    if (suppressEmail) emailStatus = "suppressed_rate_minute";
    try {
      if (suppressEmail) throw Object.assign(new Error("suppressed"), { suppressed: true });
      claim = await claimAlertEmail(env, provider, kind, now);
    } catch (claimError) {
      if (!claimError?.suppressed) {
        console.warn("AI cap alert email claim failed; email withheld.", clean(claimError?.message, 180));
        emailStatus = "claim_failed";
      }
    }
    if (claim?.claimed) {
      const message = buildAiCapAlertEmail({
        provider, kind, task, error, fallbackState, firstSeenAt, errorCount, estimatedCostUsd, capUsd
      });
      const recipient = clean(env.AI_ALERT_EMAIL, 200) || AI_ALERT_RECIPIENT;
      const result = await sendResendEmail(env, { to: [recipient], subject: message.subject, text: message.text, html: message.html }, fetchImpl);
      emailed = Boolean(result.sent);
      emailStatus = result.status || (emailed ? "sent" : "failed");
      emailSentAt = emailed ? now : null;
      await env.DB.prepare(
        "UPDATE ai_alert_email_claims SET email_sent_at=?,email_status=? WHERE provider=? AND kind=? AND claim_day=?"
      ).bind(emailSentAt, emailStatus, provider, kind, claim.day).run();
    } else if (claim) {
      emailSentAt = claim.priorSentAt;
      emailStatus = claim.priorSentAt ? "sent" : (claim.priorStatus || "throttled");
    }
    await env.DB.prepare(
      "INSERT INTO ai_provider_alerts (provider,kind,first_seen_at,last_seen_at,error_count,last_task,last_error,fallback_state,email_sent_at,email_status) VALUES (?,?,?,?,?,?,?,?,?,?) " +
      "ON CONFLICT(provider) DO UPDATE SET kind=excluded.kind,first_seen_at=excluded.first_seen_at,last_seen_at=excluded.last_seen_at,error_count=excluded.error_count,last_task=excluded.last_task,last_error=excluded.last_error,fallback_state=excluded.fallback_state,email_sent_at=excluded.email_sent_at,email_status=excluded.email_status"
    ).bind(provider, kind, firstSeenAt, now, errorCount, clean(task, 60) || null, clean(error, 500),
      clean(fallbackState, 300) || null, emailSentAt, emailStatus).run();
    return { recorded: true, emailed, emailStatus, errorCount };
  } catch (alertError) {
    console.warn("AI cap alert recording failed; generation continues.", clean(alertError?.message, 180));
    return { recorded: false, emailed: false };
  }
}

// موفقیت همان مسیر یعنی حادثه تمام شده؛ آیکن هشدار برداشته می‌شود.
// حافظه ایمیل امروز در ai_alert_email_claims عمداً پاک نمی‌شود.
export async function clearAiCapAlert(env, provider) {
  if (!env?.DB?.prepare || !provider) return;
  try {
    await env.DB.prepare("DELETE FROM ai_provider_alerts WHERE provider=?").bind(provider).run();
  } catch { /* جدول هشدار در همه محیط‌ها نیست */ }
}

export async function listAiCapAlerts(env, nowMs = Date.now()) {
  if (!env?.DB?.prepare) return [];
  try {
    const rows = await env.DB.prepare(
      "SELECT provider,kind,first_seen_at,last_seen_at,error_count,last_task,last_error,fallback_state,email_sent_at,email_status FROM ai_provider_alerts ORDER BY last_seen_at DESC"
    ).all();
    return (rows.results || []).filter((row) => isCurrentAiAlert(row, nowMs))
      .map((row) => ({ ...row, provider_label: PROVIDER_LABELS[row.provider] || row.provider }));
  } catch { return []; }
}

// هشدار پیش از سقف: مصرف برآوردی ثبت‌شده FableAI در ۳۰ روز گذشته اگر از
// ۸۰ درصد سقف تنظیم‌شده (FABLEAI_SPEND_CAP_USD، پیش‌فرض ۵۰ دلار شهرام)
// گذشت، یک هشدار آستانه‌ای ثبت و ایمیل می‌شود. عدد صورتحساب واقعی
// درگاه در پنل نیست و این برآورد با همان نرخ اعلامی پنل است.
export async function checkAiSpendThreshold(env, fetchImpl = fetch) {
  if (!env?.DB?.prepare) return { checked: false };
  try {
    const capUsd = Number(env.FABLEAI_SPEND_CAP_USD) > 0 ? Number(env.FABLEAI_SPEND_CAP_USD) : 50;
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const row = await env.DB.prepare(
      "SELECT COALESCE(SUM(CAST(json_extract(details_json,'$.estimated_cost_usd') AS REAL)),0) cost FROM audit_logs WHERE action='ai_usage_recorded' AND json_extract(details_json,'$.provider')='fableai' AND created_at>=?"
    ).bind(since).first();
    const cost = Number(row?.cost || 0);
    if (cost < capUsd * 0.8) return { checked: true, cost, capUsd, alerted: false };
    const result = await recordAiCapAlert(env, {
      provider: "fableai", kind: "threshold", task: "writing",
      error: "مصرف برآوردی ۳۰ روز گذشته به " + cost.toFixed(2) + " دلار رسید و از ۸۰ درصد سقف " + capUsd + " دلاری گذشت.",
      fallbackState: "مسیر هنوز پاسخ می‌دهد؛ پیش از رسیدن به سقف بررسی شود.",
      estimatedCostUsd: cost, capUsd
    }, fetchImpl);
    return { checked: true, cost, capUsd, alerted: result.recorded, emailed: result.emailed };
  } catch { return { checked: false }; }
}

// وضعیت جاری دسترس‌پذیری هر مسیر برای پنل: موفقیت‌های ۲۴ ساعت گذشته
// به معنی در دسترس بودن الان نیست. مبنا آخرین خطای سقف/سهمیه، پایان
// خنک‌سازی و آخرین موفقیت ثبت‌شده است، نه شمار خطای حادثه کهنه.
export async function listAiProviderStatus(env, nowMs = Date.now()) {
  const providers = ["gemini", "groq", "cloudflare", "fableai"];
  if (!env?.DB?.prepare) return [];
  try {
    const alerts = (await env.DB.prepare(
      "SELECT provider,kind,first_seen_at,last_seen_at,error_count,last_task,last_error,fallback_state,email_sent_at,email_status FROM ai_provider_alerts"
    ).all()).results || [];
    const successes = (await env.DB.prepare(
      "SELECT json_extract(details_json,'$.provider') provider,MAX(created_at) last_success_at FROM audit_logs WHERE action='ai_usage_recorded' GROUP BY provider"
    ).all()).results || [];
    const alertBy = new Map(alerts.map((r) => [r.provider, r]));
    const successBy = new Map(successes.map((r) => [r.provider, r.last_success_at]));
    return providers.map((provider) => {
      const alert = alertBy.get(provider) || null;
      const lastSuccessAt = successBy.get(provider) || null;
      const lastErrorAt = alert?.last_seen_at || null;
      const errorMs = lastErrorAt ? Date.parse(lastErrorAt) : 0;
      const successMs = lastSuccessAt ? Date.parse(lastSuccessAt) : 0;
      let state = "unknown", stateLabel = "نامعلوم", cooldownUntil = null;
      if (provider === "fableai" && alert?.kind === "cap") {
        state = "manual_cap_full"; stateLabel = "سقف دستی پر است";
      } else if (alert?.kind === "rate_minute" && nowMs - errorMs < 70 * 1000 && errorMs > successMs) {
        state = "minute_cooldown"; stateLabel = "محدودیت دقیقه‌ای";
        cooldownUntil = new Date(errorMs + 70 * 1000).toISOString();
      } else if (alert?.kind === "cap" && errorMs > successMs && nowMs - errorMs < 24 * 3600 * 1000) {
        const until = errorMs + 3600 * 1000;
        if (nowMs < until) { state = "quota_cooldown"; stateLabel = "سهمیه تمام؛ در خنک‌سازی"; cooldownUntil = new Date(until).toISOString(); }
        else { state = "quota_retry_ready"; stateLabel = "سهمیه نامعلوم؛ آماده تلاش دوباره"; cooldownUntil = new Date(until).toISOString(); }
      } else if (successMs && nowMs - successMs <= 3600 * 1000) {
        state = "available"; stateLabel = "فعال";
      } else if (successMs) {
        state = "idle"; stateLabel = "آخرین موفقیت قدیمی‌تر از یک ساعت";
      }
      return {
        provider, provider_label: PROVIDER_LABELS[provider] || provider,
        state, state_label: stateLabel, cooldown_until: cooldownUntil,
        last_success_at: lastSuccessAt, last_error_at: lastErrorAt,
        kind: alert?.kind || null, last_task: alert?.last_task || null,
        fallback_state: alert?.fallback_state || null, last_error: alert?.last_error || null
      };
    });
  } catch { return []; }
}
