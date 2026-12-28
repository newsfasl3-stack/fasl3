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
  cloudflare: "Cloudflare Workers AI",
  manus: "Manus"
};
const TASK_LABELS = {
  writing: "خبرنویسی",
  analysis: "گزارش تحلیلی",
  vision: "بررسی بصری تصویر",
  image: "تولید تصویر",
  default: "رادار و کار سبک"
};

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

// ثبت حادثه و ارسال ایمیل با حذف تکرار: برای هر مسیر در هر شبانه‌روز
// حداکثر یک ایمیل؛ خطاهای بعدی فقط شمارنده و زمان آخرین خطا را تازه
// می‌کنند. هرگز خطا به مسیر تولید پرتاب نمی‌شود.
export async function recordAiCapAlert(env, { provider, kind = "cap", task, error, fallbackState, estimatedCostUsd = null, capUsd = null }, fetchImpl = fetch) {
  if (!env?.DB?.prepare || !provider) return { recorded: false, emailed: false };
  try {
    const now = new Date().toISOString();
    const existing = await env.DB.prepare(
      "SELECT provider,kind,first_seen_at,last_seen_at,error_count,email_sent_at,email_status FROM ai_provider_alerts WHERE provider=?"
    ).bind(provider).first();
    const sameIncident = existing && existing.kind === kind;
    const firstSeenAt = sameIncident ? existing.first_seen_at : now;
    const errorCount = sameIncident ? Number(existing.error_count || 0) + 1 : 1;
    const lastEmailAt = sameIncident ? existing.email_sent_at : null;
    // ایمیل ناموفق در هر خطای بعدی دوباره فرستاده نمی‌شود؛ تلاش بعدی
    // دست‌کم یک ساعت پس از آخرین خطای ثبت‌شده است تا مسیر ایمیل هم
    // در حلقه خطا مصرف نشود. آیکون پنل در این فاصله سر جایش است.
    const lastSeenMs = existing?.last_seen_at ? new Date(existing.last_seen_at).getTime() : 0;
    const failedEmailRecently = sameIncident && !lastEmailAt && existing.email_status &&
      !["sent", "throttled", "pending"].includes(existing.email_status) &&
      Number.isFinite(lastSeenMs) && Date.now() - lastSeenMs < 3600 * 1000;
    const emailDue = !failedEmailRecently &&
      (!lastEmailAt || (Date.now() - new Date(lastEmailAt).getTime() > 24 * 3600 * 1000));
    let emailStatus = sameIncident ? "throttled" : "pending";
    let emailed = false;
    if (emailDue) {
      const message = buildAiCapAlertEmail({
        provider, kind, task, error, fallbackState, firstSeenAt, errorCount, estimatedCostUsd, capUsd
      });
      const recipient = clean(env.AI_ALERT_EMAIL, 200) || AI_ALERT_RECIPIENT;
      const result = await sendResendEmail(env, { to: [recipient], subject: message.subject, text: message.text, html: message.html }, fetchImpl);
      emailed = Boolean(result.sent);
      emailStatus = result.status || (emailed ? "sent" : "failed");
    }
    await env.DB.prepare(
      "INSERT INTO ai_provider_alerts (provider,kind,first_seen_at,last_seen_at,error_count,last_task,last_error,fallback_state,email_sent_at,email_status) VALUES (?,?,?,?,?,?,?,?,?,?) " +
      "ON CONFLICT(provider) DO UPDATE SET kind=excluded.kind,first_seen_at=excluded.first_seen_at,last_seen_at=excluded.last_seen_at,error_count=excluded.error_count,last_task=excluded.last_task,last_error=excluded.last_error,fallback_state=excluded.fallback_state,email_sent_at=excluded.email_sent_at,email_status=excluded.email_status"
    ).bind(provider, kind, firstSeenAt, now, errorCount, clean(task, 60) || null, clean(error, 500),
      clean(fallbackState, 300) || null, emailed ? now : lastEmailAt, emailStatus).run();
    return { recorded: true, emailed, emailStatus, errorCount };
  } catch (alertError) {
    console.warn("AI cap alert recording failed; generation continues.", clean(alertError?.message, 180));
    return { recorded: false, emailed: false };
  }
}

// موفقیت همان مسیر یعنی حادثه تمام شده؛ بنر هشدار برداشته می‌شود.
export async function clearAiCapAlert(env, provider) {
  if (!env?.DB?.prepare || !provider) return;
  try {
    await env.DB.prepare("DELETE FROM ai_provider_alerts WHERE provider=?").bind(provider).run();
  } catch { /* جدول هشدار در همه محیط‌ها نیست */ }
}

export async function listAiCapAlerts(env) {
  if (!env?.DB?.prepare) return [];
  try {
    const rows = await env.DB.prepare(
      "SELECT provider,kind,first_seen_at,last_seen_at,error_count,last_task,last_error,fallback_state,email_sent_at,email_status FROM ai_provider_alerts ORDER BY last_seen_at DESC"
    ).all();
    return (rows.results || []).map((row) => ({ ...row, provider_label: PROVIDER_LABELS[row.provider] || row.provider }));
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
