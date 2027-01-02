import { classifyAiCapError, isPerMinuteRateLimit, recordAiCapAlert, clearAiCapAlert, checkAiSpendThreshold } from "./ai-alerts.js";
// Shared AI provider for editorial text and radar JSON tasks.
// دستور شهرام (۸ دی ۱۴۰۵): مسیر خودکار همیشه Gemini 3.6، سپس Groq،
// سپس هر هوش رایگان دیگر (Workers AI) است. Claude/FableAI پولی از
// زنجیره خودکار کاملاً بیرون است و فقط وقتی به کار می‌رود که شهرام
// برای همان مورد در پنل صریحاً انتخابش کند (provider:"claude" با
// manual:true)؛ هیچ کار خودکاری هرگز آن را صدا نمی‌زند.
export const GEMINI_DEFAULT_MODEL = "gemini-3.6-flash";
// پس از خطای اتمام سهمیه روزانه Gemini، تا روز بعد هیچ فراخوان تازه‌ای
// به آن مسیر نمی‌رود؛ خطاهای دقیقه‌ای با خنک‌سازی کوتاه جداگانه مدیریت می‌شوند.
// سهمیه روزانه/حساب Gemini پس از 429 تا روز بعد کنار گذاشته می‌شود؛
 // خطای دقیقه‌ای همچنان با خنک‌سازی کوتاه مستقل مدیریت می‌شود.
export const GEMINI_QUOTA_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const GROQ_DEFAULT_MODEL = "qwen/qwen3.8-27b";
export const GROQ_QUOTA_COOLDOWN_MS = 60 * 60 * 1000;
// محدودیت دقیقه‌ای Groq (OTPM سازمان این حساب ۱۰۰۰ توکن خروجی در دقیقه
// است؛ حادثه ۸ دی: مصرف ۹۹۷ و درخواست ۲۴۶ و بازگشت ۱۴٫۵۸ ثانیه‌ای)
// فقط حدود یک دقیقه خنک‌سازی می‌خواهد، نه یک ساعت و نه ایمیل هشدار.
export const RATE_MINUTE_COOLDOWN_MS = 70 * 1000;
// سقف خروجی هر فراخوان Groq زیر OTPM هزارتایی می‌ماند تا یک فراخوان
// به‌تنهایی سقف دقیقه را نشکند؛ گزارش تحلیلی با خروجی بلند اصلاً به
// Groq نمی‌رود و Workers AI آن را می‌سازد. مدل qwen3.8-27b تنها مدل
// رایگان چندزبانه و چندوجهی Groq است و استدلال داخلی‌اش خاموش می‌شود
// تا توکن خروجی صرف متن شود، نه فکرکردن.
// سقف ورودی دقیقه‌ای Groq این حساب ۷۰۰۰ توکن است؛ پرامپت خبرنویسی
// بزرگ‌تر از آن با ۴۱۳ رد می‌شود و خنک‌سازی بیهوده می‌سازد. چنین
// فراخوانی اصلاً به Groq نمی‌رود و مستقیم به Workers AI می‌رسد.
export function groqInputFits(system = "", user = "") {
  return Math.ceil((String(system || "").length + String(user || "").length) / 2) <= 6500;
}
export function groqMaxOutputTokens(task, requested) {
  const cap = task === "vision" ? 400 : task === "writing" ? 900 : 700;
  return Math.max(64, Math.min(Number(requested) || cap, cap));
}
const clean = (value, max = 500) => String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
// Qwen علی‌بابا (Alibaba Cloud Model Studio، نشانی بین‌المللی سازگار با
// OpenAI): مسیر ارزانِ پولی میان Gemini رایگان و Groq. فقط وقتی سرّ
// DASHSCOPE_API_KEY در Worker ثبت شده باشد وارد زنجیره می‌شود؛ بدون کلید
// هیچ رفتاری عوض نمی‌شود. نرخ‌ها دلار برای هر میلیون توکن و از صفحه
// رسمی قیمت Model Studio است (خوانده‌شده ۱۲ دی ۱۴۰۵) و با متغیرهای
// QWEN_PRICE_INPUT_PER_M و QWEN_PRICE_OUTPUT_PER_M قابل اصلاح است.
// بررسی تصویر، رادار و ترجمه به این مسیر نمی‌آیند و رایگان می‌مانند.
export const QWEN_DEFAULT_BASE_URL = "https://dashscope-intl.aliyuncs.com/compatible-mode/v1";
export const QWEN_LIGHT_MODEL = "qwen3.8-flash";
export const QWEN_WRITING_MODEL = "qwen-plus";
export const QWEN_PRICE_PER_MILLION = {
  "qwen3.8-flash": { input: 0.15, output: 0.47 },
  "qwen-flash": { input: 0.05, output: 0.40 },
  "qwen-plus": { input: 0.40, output: 1.20 },
  "qwen3.8-max": { input: 2.00, output: 6.00 }
};
// سقف روزانه دلاری Qwen: پیش‌فرض یک دلار در ۲۴ ساعت. با رسیدن به سقف،
// این مسیر تا خالی شدن پنجره کنار می‌رود و زنجیره رایگان ادامه می‌دهد.
export function qwenDailyCapUsd(env = {}) {
  return Number(env.QWEN_DAILY_CAP_USD) > 0 ? Number(env.QWEN_DAILY_CAP_USD) : 1;
}
export function qwenRates(env = {}, model = "") {
  const key = String(model || "").replace(/^qwen:/, "");
  const known = QWEN_PRICE_PER_MILLION[key] || QWEN_PRICE_PER_MILLION[QWEN_WRITING_MODEL];
  const input = Number(env.QWEN_PRICE_INPUT_PER_M), output = Number(env.QWEN_PRICE_OUTPUT_PER_M);
  return { input: input > 0 ? input : known.input, output: output > 0 ? output : known.output };
}
export function estimateQwenCostUsd(env, { system = "", user = "", maxOutputTokens = 0, model = "" } = {}) {
  const rates = qwenRates(env, model);
  const inputTokens = Math.ceil((String(system || "").length + String(user || "").length) / 2);
  return (inputTokens * rates.input + Math.max(0, Number(maxOutputTokens) || 0) * rates.output) / 1000000;
}
export function qwenConfigured(env = {}) {
  return Boolean(env?.DASHSCOPE_API_KEY) && String(env?.QWEN_ENABLED ?? "true").toLowerCase() !== "false";
}
export async function qwenDailyBudgetReached(env) {
  if (!env?.DB?.prepare) return false;
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const row = await env.DB.prepare(
      "SELECT COALESCE(SUM(CAST(json_extract(details_json,'$.estimated_cost_usd') AS REAL)),0) cost FROM audit_logs WHERE action IN ('ai_usage_recorded','ai_usage_failed') AND json_extract(details_json,'$.provider')='qwen' AND created_at>=?"
    ).bind(since).first();
    return Number(row?.cost || 0) >= qwenDailyCapUsd(env);
  } catch {
    // نگهبان پول هنگام خطای پایگاه داده بسته می‌ماند، نه باز.
    return true;
  }
}
// مسیرهای رایگان تازه (دستور ۱۲ دی ۱۴۰۵: «با کلیدهای رایگان»):
// Mistral (طرح رایگان La Plateforme) و مدل‌های رایگان OpenRouter. هر دو
// با قالب OpenAI کار می‌کنند و فقط با ثبت کلید خودشان وارد زنجیره
// می‌شوند. OpenRouter فقط با شناسه مدلی که به «:free» ختم شود پذیرفته
// می‌شود تا این مسیر هرگز نتواند هزینه بسازد. سقف شمار فراخوان روزانه
// زیر سهمیه رایگان هر سرویس می‌ماند تا به خطای سهمیه نخوریم.
// توجه: سرویس‌های رایگان ممکن است متن ورودی را برای آموزش مدل به کار
// ببرند؛ فقط محتوای عمومی خبر از این مسیرها می‌گذرد.
export const MISTRAL_BASE_URL = "https://api.mistral.ai/v1";
export const MISTRAL_LIGHT_MODEL = "mistral-small-latest";
export const MISTRAL_WRITING_MODEL = "mistral-large-latest";
export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
export const FREE_ROUTE_COOLDOWN_MS = 60 * 60 * 1000;
export function mistralConfigured(env = {}) {
  return Boolean(env?.MISTRAL_API_KEY) && String(env?.MISTRAL_ENABLED ?? "true").toLowerCase() !== "false";
}
// مدل پیش‌فرض رایگان OpenRouter: Gemma 4 31B گوگل (چندزبانه). فهرست مدل‌های
// رایگان OpenRouter مرتب عوض می‌شود؛ شناسه با متغیر OPENROUTER_MODEL قابل
// تغییر است و فقط شناسه پایان‌یافته با «:free» یا مسیریاب رایگان خود
// OpenRouter (openrouter/free) پذیرفته می‌شود.
export const OPENROUTER_DEFAULT_FREE_MODEL = "google/gemma-4-31b-it:free";
export function openRouterFreeModel(env = {}) {
  const raw = env?.OPENROUTER_MODEL;
  const model = raw === undefined || raw === null || String(raw).trim() === "" ? OPENROUTER_DEFAULT_FREE_MODEL : clean(raw, 120);
  return /:free$/.test(model) || model === "openrouter/free" ? model : "";
}
// خطای پیکربندی مسیرهای کلیددار (کلید نادرست، اعتبار تمام، مدل حذف‌شده):
// مانند خطای سقف، یک ساعت مسیر را کنار می‌گذارد و هشدار می‌سازد تا هر
// فراخوان دوباره به همان خطا نخورد.
export function isKeyedRouteConfigError(provider, error) {
  return ["mistral", "openrouter", "qwen"].includes(provider)
    && /پاسخ (401|402|403|404) داد/.test(String(error?.message || error || ""));
}
export function openRouterConfigured(env = {}) {
  return Boolean(env?.OPENROUTER_API_KEY) && Boolean(openRouterFreeModel(env))
    && String(env?.OPENROUTER_ENABLED ?? "true").toLowerCase() !== "false";
}
export function freeRouteDailyCallCap(env = {}, provider = "") {
  const raw = provider === "mistral" ? env.MISTRAL_DAILY_CALL_CAP : env.OPENROUTER_DAILY_CALL_CAP;
  const fallback = provider === "mistral" ? 400 : 45;
  const cap = raw === undefined || raw === null || raw === "" ? fallback : Number(raw);
  return Number.isFinite(cap) && cap > 0 ? cap : fallback;
}
async function freeRouteDailyCallCapReached(env, provider) {
  if (!env?.DB?.prepare) return false;
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const row = await env.DB.prepare(
      "SELECT COUNT(*) AS calls FROM audit_logs WHERE action='ai_usage_recorded' AND created_at>=? AND json_extract(details_json,'$.provider')=?"
    ).bind(since, provider).first();
    return Number(row?.calls || 0) >= freeRouteDailyCallCap(env, provider);
  } catch { return false; }
}
// زمینه هر فراخوان (شناسه سوژه/خبر، نوع عملیات، علت و شماره تلاش) تا
// هزینه «هر خبر» از audit_logs قابل محاسبه باشد. زمینه با پوشاندن env
// همان عملیات منتقل می‌شود و فراخوان‌های دیگر آن را نمی‌بینند.
export function withAiContext(env, context = {}) {
  if (!env || typeof env !== "object") return env;
  const merged = { ...(env.__aiContext || {}), ...context };
  return Object.assign(Object.create(env), { __aiContext: merged });
}
function aiContextDetails(env, options = {}) {
  const source = { ...(env?.__aiContext || {}), ...(options?.context || {}) };
  const out = {};
  for (const key of ["radar_item_id", "article_id", "story_idea_id", "operation", "reason"]) {
    const value = clean(source[key], 120);
    if (value) out[key] = value;
  }
  const attempt = Number(source.attempt);
  if (Number.isFinite(attempt) && attempt > 0) out.attempt = Math.floor(attempt);
  return out;
}
function parseJsonText(raw) {
  const value = String(raw || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  try { return JSON.parse(value); } catch {}
  const match = value.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("خروجی هوش مصنوعی قالب JSON معتبر ندارد.");
  return JSON.parse(match[0]);
}
function cloudflareText(result) {
  if (typeof result === "string") return result;
  if (typeof result?.response === "string") return result.response;
  const choice = result?.choices?.[0], content = choice?.message?.content ?? choice?.text;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map((part) => part?.text || "").join("");
  return "";
}

const FABLEAI_PRICE_PER_MILLION = {"claude-haiku-5-5":13.33,"claude-sonnet-5-6":12.90,"claude-opus-5-6":12.50};
export const FABLEAI_CAP_COOLDOWN_MS = 60 * 60 * 1000;
// برآورد محافظه‌کارانه هزینه یک فراخوان FableAI پیش از ارسال: ورودی با
// نصف نویسه‌ها (فارسی پرتوکن‌تر از انگلیسی است) و خروجی با سقف درخواستی.
// تصویر دیگر سقف ۲۰۰۰ توکنی ندارد: در حادثه ۸ دی هر بررسی بصری حدود
// ۱۴۰ تا ۲۵۹ هزار توکن ورودی ثبت کرد، چون درگاه داده base64 عکس را
// عملاً مانند متن توکن‌شماری می‌کند. برای رزرو پیش از فراخوان، هر دو
// نویسه base64 یک توکن شمرده می‌شود (کف ۲۰۰۰ توکن برای تصویر کوچک) تا
// برآورد به مصرف واقعی نزدیک و محافظه‌کارانه باشد؛ بندانگشتی ۳۲
// کیلوبایتی حدود ۲۲ هزار توکن و تصویر ۲۵۰ کیلوبایتی حدود ۱۷۰ هزار
// توکن رزرو می‌گیرد. همین برآورد برای شمردن شکست‌ها در نگهبان ساعتی
// هم به کار می‌رود؛ شکستِ پس از تولید ممکن است در درگاه هزینه ساخته
// باشد و نباید برای نگهبان نامرئی بماند.
export function estimateFableAiCostUsd({ system = "", user = "", image = null, maxOutputTokens = 0, model = "" } = {}) {
  const rate = FABLEAI_PRICE_PER_MILLION[String(model || "").replace(/^fableai:/, "")] ?? 13.33;
  const imageTokens = image?.data ? Math.max(2000, Math.ceil(String(image.data).length / 2)) : 0;
  const inputTokens = Math.ceil((String(system || "").length + String(user || "").length) / 2) + imageTokens;
  return (inputTokens + Math.max(0, Number(maxOutputTokens) || 0)) * rate / 1000000;
}
async function recordAiFailure(env, provider, task, primary, model, estimatedCostUsd, error, context = {}) {
  if (!env?.DB?.prepare || !["fableai", "qwen"].includes(provider)) return;
  try {
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES (?, NULL, ?, ?, ?, ?)")
      .bind(id, "ai_usage_failed", "ai_request", id, JSON.stringify({
        provider, model: String(model || "unknown").replace(/^(fableai|qwen):/, ""), task,
        fallback_used: provider !== primary, estimated_cost_usd: estimatedCostUsd,
        cost_basis: "conservative pre-call estimate; failed calls count toward the spend guard",
        error: clean(error?.message || error, 240), ...context
      })).run();
  } catch (recordError) { console.warn("AI failure audit logging failed.", clean(recordError?.message, 180)); }
}
// رزرو هزینه پیش از فراخوان پولی: فراخوان‌های موازی (دسته بصری، منابع
// رادار، کرون‌های هم‌پوشان) پیش از ثبت نتیجه یکدیگر را در نگهبان ساعتی
// می‌بینند. رزرو پس از پایان فراخوان حذف و هزینه واقعی/شکست ثبت می‌شود؛
// اگر اجرا وسط فراخوان بمیرد، رزرو تا یک ساعت محافظه‌کارانه شمرده می‌شود.
async function reserveFableAiSpend(env, task, model, estimatedCostUsd) {
  if (!env?.DB?.prepare) return null;
  const id = crypto.randomUUID(), reservedAtMs = Date.now();
  await env.DB.prepare("INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES (?, NULL, ?, ?, ?, ?)")
    .bind(id, "ai_usage_reserved", "ai_request", id, JSON.stringify({
      provider: "fableai", model: String(model || "unknown").replace(/^fableai:/, ""), task,
      estimated_cost_usd: estimatedCostUsd, reserved_at_ms: reservedAtMs,
      cost_basis: "pre-call reservation for the hourly guard"
    })).run();
  return { id, reservedAtMs };
}
async function releaseFableAiReservation(env, id) {
  if (!id || !env?.DB?.prepare) return;
  try { await env.DB.prepare("DELETE FROM audit_logs WHERE id=? AND action='ai_usage_reserved'").bind(id).run(); } catch {}
}
async function recordAiUsage(env, result, task, primary, estimate = null, context = {}, durationMs = null) {
  if (!env?.DB?.prepare) return;
  try {
    const usage = result?.usage || {};
    const numberOrNull = (value) => value !== undefined && value !== null && Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : null;
    const inputTokens = numberOrNull(usage.input_tokens), outputTokens = numberOrNull(usage.output_tokens);
    const cacheCreate = numberOrNull(usage.cache_creation_input_tokens) ?? 0, cacheRead = numberOrNull(usage.cache_read_input_tokens) ?? 0;
    const rawModel = String(result?.model || "unknown"), model = rawModel.replace(/^(fableai|qwen):/, "");
    const provider = String(result?.provider || "unknown"), rate = provider === "fableai" ? FABLEAI_PRICE_PER_MILLION[model] : null;
    const qwenRate = provider === "qwen" ? qwenRates(env, model) : null;
    const cost = qwenRate
      ? (inputTokens !== null && outputTokens !== null
        ? (inputTokens * qwenRate.input + outputTokens * qwenRate.output) / 1000000
        : Number.isFinite(estimate) ? estimate : null)
      : rate !== undefined && rate !== null && inputTokens !== null && outputTokens !== null
      ? ((inputTokens + outputTokens + cacheCreate + cacheRead) * rate / 1000000)
      : provider === "fableai" && Number.isFinite(estimate) ? estimate : null;
    const id = crypto.randomUUID();
    const details = {
      provider, model, task, fallback_used: provider !== primary,
      input_tokens: inputTokens, output_tokens: outputTokens,
      cache_creation_input_tokens: cacheCreate, cache_read_input_tokens: cacheRead,
      total_tokens: inputTokens === null || outputTokens === null ? null : inputTokens + outputTokens + cacheCreate + cacheRead,
      estimated_cost_usd: cost, price_per_million_usd: rate ?? null,
      ...(qwenRate ? { price_input_per_million_usd: qwenRate.input, price_output_per_million_usd: qwenRate.output } : {}),
      cost_basis: qwenRate ? "Alibaba Cloud Model Studio international list price; separate input/output rates"
        : rate == null ? null : "FableAI published per-million rate; input/output/cache at same rate; excludes fixed per-request overhead",
      usage_available: inputTokens !== null && outputTokens !== null,
      ...(Number.isFinite(durationMs) ? { duration_ms: Math.max(0, Math.round(durationMs)) } : {}),
      ...context
    };
    await env.DB.prepare("INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES (?, NULL, ?, ?, ?, ?)")
      .bind(id, "ai_usage_recorded", "ai_request", id, JSON.stringify(details)).run();
  } catch (error) { console.warn("AI usage audit logging failed; generation continues.", clean(error?.message, 180)); }
}

// GLM-4.7-Flash مدل استدلالی است: با استدلال داخلی روشن، یک خبر فارسی
// بیش از ۶۰ ثانیه طول می‌کشید و تولید در مهلت پس‌زمینه/بازیابی می‌مرد؛
// با enable_thinking:false همان کار حدود ۶ تا ۱۰ ثانیه تمام می‌شود.
async function runCloudflare(env, system, user, { temperature, maxOutputTokens, model, timeoutMs, task }) {
  // حداقل طول و کیفیت خبر در drafts.js و متناسب با قالب سنجیده می‌شود؛
  // مسیر جایگزین نباید برای همه خبرها تحلیل یا حجم غیرضروری تحمیل کند.
  const lengthNote = task === "writing"
    ? "\nبدنه خبر را با نثر پیوسته و متناسب با مستندات، در حدود ۳۰۰ تا ۳۳۰ واژه فارسی و هرگز کمتر از ۲۵۰ واژه تنظیم کنید؛ معمولاً ۵ تا ۷ بند طبیعی کافی است. کمبود حجم را با تکرار، جمله‌های کلی، میان‌تیتر یا تحلیل حقوقی تحمیلی جبران نکنید. اگر موضوع واقعاً بر حقوق یا تکالیف اشخاص اثر دارد، همان اثر را مستند و متناسب توضیح دهید؛ اگر خبر صرفاً اطلاع‌رسانی است، تحلیل حقوقی یا استناد قانونی اضافه نکنید. هیچ قانون، شماره ماده، آمار، نام مقام یا مسیر اداری را از خود نسازید. دستور اختصاصی تحریریه و قالب خروجی مقدم است."
    : task === "analysis"
    ? "\nتوجه پایانی: بدنه (body) را دست‌کم ۱۲۰۰ واژه بنویسید؛ متن کوتاه‌تر از ۹۰۰ واژه رد می‌شود و باید همان‌جا کامل شود."
    : "";
  system = String(system || "") + lengthNote;
  if (!env?.AI?.run) throw new Error("اتصال Workers AI از طریق binding با نام AI در دسترس نیست.");
  let timeout, result;
  try {
    result = await Promise.race([
      env.AI.run(model, { messages: [{ role: "system", content: String(system || "") }, { role: "user", content: String(user || "") }], temperature, max_tokens: maxOutputTokens, response_format: { type: "json_object" }, chat_template_kwargs: { enable_thinking: false } }),
      new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error("مهلت پاسخ Cloudflare AI به پایان رسید.")), timeoutMs); })
    ]);
  } finally { if (timeout) clearTimeout(timeout); }
  let content = cloudflareText(result);
  if (!content) throw new Error("پاسخ Workers AI فاقد متن قابل‌خواندن است.");
  let value, usedModel = model;
  try {
    value = parseJsonText(content);
  } catch (firstError) {
    // ابتدا همان مدل ارزان‌تر یک بار با دستور قالب سخت‌گیرانه‌تر تلاش می‌کند.
    // مدل Qwen فقط اگر هر دو پاسخ GLM واقعاً JSON نامعتبر باشند فراخوانی می‌شود؛
    // در مسیر عادی یا خطای محتوایی هرگز هزینه مدل بزرگ‌تر تحمیل نمی‌شود.
    const retryMaxTokens = Math.min(16384, Math.max(maxOutputTokens, Math.ceil(maxOutputTokens * 1.25)));
    let retryTimer, retryResult;
    try {
      retryResult = await Promise.race([
        env.AI.run(model, {
          messages: [
            { role: "system", content: String(system || "") + "\n\nقالب خروجی اجباری: فقط یک شیء JSON کامل و معتبر با همان کلیدهای درخواستی برگردانید؛ هیچ مقدمه، توضیح، Markdown یا کدبلاک اضافه نکنید." },
            { role: "user", content: String(user || "") + "\n\nپاسخ قبلی قابل‌پردازش نبود. همین درخواست را دوباره انجام دهید و فقط شیء JSON معتبر برگردانید." }
          ],
          temperature: 0,
          max_tokens: retryMaxTokens,
          response_format: { type: "json_object" },
          reasoning_effort: "low",
          chat_template_kwargs: { enable_thinking: false }
        }),
        new Promise((_, reject) => { retryTimer = setTimeout(() => reject(new Error("مهلت تلاش دوم Workers AI برای تولید JSON به پایان رسید.")), timeoutMs); })
      ]);
    } finally { if (retryTimer) clearTimeout(retryTimer); }
    content = cloudflareText(retryResult);
    try {
      if (!content) throw new Error("پاسخ دوم Workers AI فاقد متن قابل‌خواندن است.");
      value = parseJsonText(content);
      result = retryResult;
    } catch (secondError) {
      // آخرین مسیر فقط برای ترمیم قالب خروجی است، نه جایگزینی معمول مدل:
      // Qwen 3.8 با پنجره بلندتر تلاش می‌کند همان داده را به JSON معتبر تبدیل کند.
      const recoveryModel = "@cf/qwen/qwen3.8-27b";
      let recoveryTimer, recoveryResult;
      try {
        recoveryResult = await Promise.race([
          env.AI.run(recoveryModel, {
            messages: [
              { role: "system", content: String(system || "") + "\n\nفقط یک شیء JSON کامل و معتبر با کلیدهای خواسته‌شده برگردانید. هیچ مقدمه، Markdown یا متن بیرون از JSON ننویسید. هیچ واقعیت تازه‌ای نسازید." },
              { role: "user", content: String(user || "") + "\n\nدو پاسخ قبلی قابل‌پردازش نبودند. همان درخواست را با دقت انجام دهید و فقط JSON معتبر برگردانید." }
            ],
            temperature: 0,
            max_tokens: Math.min(4096, Math.max(1200, Number(maxOutputTokens) || 1200)),
            response_format: { type: "json_object" },
            reasoning_effort: "low",
            chat_template_kwargs: { enable_thinking: false }
          }),
          new Promise((_, reject) => { recoveryTimer = setTimeout(() => reject(new Error("مهلت بازیابی نهایی JSON با Qwen به پایان رسید.")), timeoutMs); })
        ]);
      } finally { if (recoveryTimer) clearTimeout(recoveryTimer); }
      const recoveryContent = cloudflareText(recoveryResult);
      try {
        if (!recoveryContent) throw new Error("پاسخ بازیابی Qwen فاقد متن قابل‌خواندن است.");
        value = parseJsonText(recoveryContent);
        result = recoveryResult;
        usedModel = recoveryModel;
      } catch (recoveryError) {
        throw new Error("خروجی JSON در GLM و تلاش دوم و مسیر بازیابی Qwen نامعتبر بود: " +
          clean(firstError?.message, 100) + "؛ " + clean(secondError?.message, 100) + "؛ " + clean(recoveryError?.message, 100));
      }
    }
  }
  return { value, model: "cloudflare:" + usedModel, provider: "cloudflare", usage: result?.usage || null };
}

// بررسی بصری مستقل از سهمیه Gemini و Groq با مدل چندوجهی Workers AI.
async function runCloudflareVision(env, system, user, { maxOutputTokens, model, timeoutMs, image }) {
  if (!env?.AI?.run) throw new Error("اتصال Workers AI از طریق binding با نام AI در دسترس نیست.");
  if (!image?.data || !image?.mime) throw new Error("تصویر برای بررسی بصری ناقص است.");
  // Workers AI model schema expects raw base64 bytes in the image field.
  const imageBase64 = image.data;
  const visionMaxTokens = Math.min(1200, Math.max(700, Number(maxOutputTokens) || 500));
  const call = async (systemPrompt, userPrompt, maxTokens) => {
    let timer, result;
    try {
      result = await Promise.race([
        env.AI.run(model, {
          messages: [
            { role: "system", content: String(systemPrompt || "") },
            { role: "user", content: String(userPrompt || "") }
          ],
          image: imageBase64,
          temperature: 0,
          max_tokens: maxTokens,
          response_format: { type: "json_object" },
          reasoning_effort: "low",
          chat_template_kwargs: { enable_thinking: false }
        }),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("مهلت بررسی تصویر با Workers AI به پایان رسید.")), timeoutMs); })
      ]);
    } finally { if (timer) clearTimeout(timer); }
    return result;
  };
  let result = await call(system, user, visionMaxTokens);
  let content = cloudflareText(result);
  if (!content) throw new Error("پاسخ بررسی تصویر Workers AI فاقد متن قابل‌خواندن است.");
  let value;
  try {
    value = parseJsonText(content);
  } catch (firstError) {
    // اگر JSON ناقص/نامعتبر بود، فقط یک بار با همان تصویر و قالب سخت‌گیرانه‌تر تلاش می‌کنیم.
    const retrySystem = String(system || "") + "\n\nفقط یک شیء JSON کامل و معتبر با همه کلیدهای درخواستی برگردانید؛ هیچ متن یا Markdown اضافه نکنید.";
    const retryUser = String(user || "") + "\n\nپاسخ قبلی JSON معتبر نبود. تصویر را دوباره بررسی کنید و فقط JSON معتبر برگردانید.";
    result = await call(retrySystem, retryUser, Math.min(1600, Math.ceil(visionMaxTokens * 1.25)));
    content = cloudflareText(result);
    if (!content) throw new Error("پاسخ دوم بررسی تصویر Workers AI فاقد متن است؛ پاسخ اول: " + clean(firstError?.message, 120));
    value = parseJsonText(content);
  }
  return { value, model: "cloudflare:" + model, provider: "cloudflare", usage: result?.usage || null };
}
async function runGemini(env, system, user, { temperature, maxOutputTokens, model, timeoutMs, image }) {
  const apiKey = env?.GEMINI_API_KEY;
  if (!apiKey) throw new Error("کلید Gemini در Secrets تنظیمات Worker ثبت نشده است.");
  const candidate = clean(model || env.GEMINI_RADAR_MODEL, 100) || GEMINI_DEFAULT_MODEL;
  const parts = [{ text: String(user || "") }];
  if (image?.data && image?.mime) parts.unshift({ inlineData: { mimeType: image.mime, data: image.data } });
  const request = () => fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(candidate) + ":generateContent", {
    method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: String(system || "") }] }, contents: [{ role: "user", parts }],
      generationConfig: { temperature, maxOutputTokens, responseMimeType: "application/json" } }),
    signal: AbortSignal.timeout(timeoutMs)
  });
  let response = await request();
  if ([500, 502, 503, 504].includes(response.status)) { await new Promise((resolve) => setTimeout(resolve, 1200)); response = await request(); }
  if (!response.ok) throw new Error("Gemini پاسخ " + response.status + " داد: " + clean(await response.text(), 350));
  const data = await response.json();
  const content = (data.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join("").trim();
  if (!content) throw new Error("پاسخ Gemini فاقد متن قابل‌خواندن است.");
  return { value: parseJsonText(content), model: "gemini:" + candidate, provider: "gemini",
    finishReason: data.candidates?.[0]?.finishReason || null,
    usage: { input_tokens: data.usageMetadata?.promptTokenCount, output_tokens: data.usageMetadata?.candidatesTokenCount } };
}

// Groq (groq.com، رده رایگان) پشتیبان دوم مسیر خودکار است؛ کلید در
// سرّ GROQ_API_KEY Worker می‌نشیند و تا ثبت آن، این مسیر در زنجیره
// نمی‌آید و Workers AI جایگزین می‌ماند. قالب OpenAI-compatible است و
// مدل پیش‌فرض qwen/qwen3.8-27b چندزبانه و چندوجهی است؛ تصویر برای
// بررسی بصری با data URI فرستاده می‌شود. خطای سهمیه ۴۲۹ مانند Gemini
// یک ساعت خنک‌سازی دارد و در همان فراخوان تکرار نمی‌شود.
async function runGroq(env, system, user, { temperature, maxOutputTokens, model, timeoutMs, image }) {
  const apiKey = env?.GROQ_API_KEY;
  if (!apiKey) throw new Error("کلید Groq در Secrets تنظیمات Worker ثبت نشده است.");
  const candidate = clean(model || env.GROQ_MODEL, 100) || GROQ_DEFAULT_MODEL;
  const userContent = image?.data && image?.mime
    ? [{ type: "image_url", image_url: { url: "data:" + image.mime + ";base64," + image.data } }, { type: "text", text: String(user || "") }]
    : String(user || "");
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + apiKey },
    body: JSON.stringify({ model: candidate, temperature, max_tokens: maxOutputTokens, response_format: { type: "json_object" },
      ...(/^qwen\//.test(candidate) ? { reasoning_effort: "none" } : /^openai\/gpt-oss/.test(candidate) ? { reasoning_effort: "low" } : {}),
      messages: [{ role: "system", content: String(system || "") }, { role: "user", content: userContent }] }),
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!response.ok) throw new Error("Groq پاسخ " + response.status + " داد: " + clean(await response.text(), 350));
  const data = await response.json();
  const content = String(data.choices?.[0]?.message?.content || "").trim();
  if (!content) throw new Error("پاسخ Groq فاقد متن قابل‌خواندن است.");
  return { value: parseJsonText(content), model: "groq:" + (data.model || candidate), provider: "groq",
    finishReason: data.choices?.[0]?.finish_reason || null,
    usage: { input_tokens: data.usage?.prompt_tokens, output_tokens: data.usage?.completion_tokens } };
}
async function runQwen(env, system, user, { temperature, maxOutputTokens, model, timeoutMs }) {
  const apiKey = env?.DASHSCOPE_API_KEY;
  if (!apiKey) throw new Error("کلید Qwen علی‌بابا در Secrets تنظیمات Worker ثبت نشده است.");
  const baseUrl = clean(env.QWEN_BASE_URL, 200).replace(/\/+$/, "") || QWEN_DEFAULT_BASE_URL;
  // مسیر پولی در همان فراخوان دوباره تلاش نمی‌شود؛ خطا به مسیر بعدی می‌رسد.
  // استدلال داخلی خاموش است تا توکن خروجی گران‌تر «حالت تفکر» خرج نشود.
  const response = await fetch(baseUrl + "/chat/completions", {
    method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + apiKey },
    body: JSON.stringify({ model, temperature, max_tokens: maxOutputTokens, response_format: { type: "json_object" }, enable_thinking: false,
      messages: [{ role: "system", content: String(system || "") }, { role: "user", content: String(user || "") }] }),
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!response.ok) throw new Error("Qwen پاسخ " + response.status + " داد: " + clean(await response.text(), 350));
  const data = await response.json();
  const content = String(data.choices?.[0]?.message?.content || "").trim();
  if (!content) throw new Error("پاسخ Qwen فاقد متن قابل‌خواندن است.");
  return { value: parseJsonText(content), model: "qwen:" + (data.model || model), provider: "qwen",
    finishReason: data.choices?.[0]?.finish_reason || null,
    usage: { input_tokens: data.usage?.prompt_tokens, output_tokens: data.usage?.completion_tokens } };
}
// فراخوان مشترک سرویس‌های سازگار با OpenAI (Mistral و OpenRouter رایگان).
async function runOpenAiCompatible({ label, provider, baseUrl, apiKey, model, system, user, temperature, maxOutputTokens, timeoutMs, jsonMode = true }) {
  if (!apiKey) throw new Error("کلید " + label + " در Secrets تنظیمات Worker ثبت نشده است.");
  const response = await fetch(baseUrl + "/chat/completions", {
    method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + apiKey },
    body: JSON.stringify({ model, temperature, max_tokens: maxOutputTokens, ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
      messages: [{ role: "system", content: String(system || "") }, { role: "user", content: String(user || "") }] }),
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!response.ok) throw new Error(label + " پاسخ " + response.status + " داد: " + clean(await response.text(), 350));
  const data = await response.json();
  const rawContent = data.choices?.[0]?.message?.content;
  const content = (Array.isArray(rawContent) ? rawContent.map((part) => part?.text || "").join("") : String(rawContent || "")).trim();
  if (!content) throw new Error("پاسخ " + label + " فاقد متن قابل‌خواندن است.");
  return { value: parseJsonText(content), model: provider + ":" + (data.model || model), provider,
    finishReason: data.choices?.[0]?.finish_reason || null,
    usage: { input_tokens: data.usage?.prompt_tokens, output_tokens: data.usage?.completion_tokens } };
}
async function providerCapCoolingDown(env, provider, cooldownMs) {
  if (!env?.DB?.prepare) return false;
  try {
    const row = await env.DB.prepare("SELECT kind,last_seen_at FROM ai_provider_alerts WHERE provider=?").bind(provider).first();
    const last = row?.last_seen_at ? new Date(row.last_seen_at).getTime() : 0;
    const effective = row?.kind === "rate_minute" ? RATE_MINUTE_COOLDOWN_MS : cooldownMs;
    return Number.isFinite(last) && last > 0 && Date.now() - last < effective;
  } catch { return false; }
}
const geminiQuotaCoolingDown = (env) => providerCapCoolingDown(env, "gemini", GEMINI_QUOTA_COOLDOWN_MS);
const groqQuotaCoolingDown = (env) => providerCapCoolingDown(env, "groq", GROQ_QUOTA_COOLDOWN_MS);
// خطای سقف/اعتبار Qwen یک ساعت این مسیر را کنار می‌گذارد تا هر چرخه دوباره به آن نخورد.
export const QWEN_CAP_COOLDOWN_MS = 60 * 60 * 1000;
const qwenCapCoolingDown = (env) => providerCapCoolingDown(env, "qwen", QWEN_CAP_COOLDOWN_MS);
// مسیر پولیِ به‌سقف‌خورده هم مانند Gemini یک ساعت کنار می‌رود؛ پیش‌تر هر
// فراخوان بعدی دوباره FableAI را می‌زد و فقط بعد از آن به جایگزین می‌رسید.
const fableAiCapCoolingDown = (env) => providerCapCoolingDown(env, "fableai", FABLEAI_CAP_COOLDOWN_MS);
async function providerSettings(env) {
  const defaults = { gemini_enabled: true, groq_enabled: true, claude_enabled: true };
  if (!env?.DB?.prepare) return defaults;
  try {
    let row = null;
    try { row = await env.DB.prepare("SELECT gemini_enabled, claude_enabled, groq_enabled FROM ai_provider_settings WHERE id=1").first(); }
    catch { row = await env.DB.prepare("SELECT gemini_enabled, claude_enabled FROM ai_provider_settings WHERE id=1").first(); }
    return row && ("gemini_enabled" in row || "claude_enabled" in row)
      ? { gemini_enabled: Number(row.gemini_enabled) === 1, claude_enabled: Number(row.claude_enabled) === 1,
          groq_enabled: row.groq_enabled === undefined || row.groq_enabled === null ? true : Number(row.groq_enabled) === 1 }
      : defaults;
  } catch { return defaults; }
}
// انتخاب دستی Claude فقط با پرچم صریح manual معتبر است؛ هر فراخوان
// دیگری، از جمله کرون و تولید خودکار، مسیر پولی را نمی‌بیند.
function manualClaudeSelected(options = {}) {
  return options.manual === true && ["claude", "fableai"].includes(String(options.provider || "").toLowerCase());
}
async function geminiDailyCallCapReached(env) {
  if (!env?.DB?.prepare) return false;
  const raw = env.GEMINI_DAILY_CALL_CAP;
  const cap = raw === undefined || raw === null || raw === "" ? 5 : Number(raw);
  if (!Number.isFinite(cap) || cap <= 0) return false;
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const row = await env.DB.prepare(
      "SELECT COUNT(*) AS calls FROM audit_logs WHERE action='ai_usage_recorded' AND created_at>=? AND json_extract(details_json,'$.provider')='gemini'"
    ).bind(since).first();
    return Number(row?.calls || 0) >= cap;
  } catch { return false; }
}
async function automaticCandidates(env, settings, { vision = false, task = "default" } = {}) {
  const [geminiCooling, geminiBudgetReached] = await Promise.all([
    geminiQuotaCoolingDown(env),
    geminiDailyCallCapReached(env)
  ]);
  // سهمیه محدود Groq برای امتیازدهی رادار مناسب نیست؛ رادار پس از Gemini
  // مستقیماً به Workers AI می‌رود تا 429های OTPM زنجیره را متوقف نکند.
  const groqCooling = task === "radar" || task === "translation" ? true : await groqQuotaCoolingDown(env);
  const order = task === "radar" ? ["gemini", "cloudflare"]
    : task === "translation" ? ["cloudflare", "gemini"]
    : vision ? ["gemini", "groq", "cloudflare"]
    // رایگان‌ها اول: Gemini ← Mistral ← OpenRouter رایگان ← Groq؛ سپس Qwen
    // ارزانِ پولی (اگر کلید دارد) و در پایان Workers AI.
    : ["gemini", "mistral", "openrouter", "groq", "qwen", "cloudflare"];
  const freeRouteUsable = async (provider, configured) => order.includes(provider) && configured
    && !(await providerCapCoolingDown(env, provider, FREE_ROUTE_COOLDOWN_MS))
    && !(await freeRouteDailyCallCapReached(env, provider));
  const mistralUsable = await freeRouteUsable("mistral", mistralConfigured(env));
  const openRouterUsable = await freeRouteUsable("openrouter", openRouterConfigured(env));
  // Qwen فقط برای متن (خبر، گزارش و کار سبک) و فقط با کلید ثبت‌شده،
  // بیرون از خنک‌سازی و زیر سقف روزانه دلاری وارد زنجیره می‌شود.
  const qwenUsable = order.includes("qwen") && qwenConfigured(env)
    && !(await qwenCapCoolingDown(env)) && !(await qwenDailyBudgetReached(env));
  return order.filter((provider) =>
    provider === "qwen" ? qwenUsable
    : provider === "mistral" ? mistralUsable
    : provider === "openrouter" ? openRouterUsable
    : provider === "gemini" ? settings.gemini_enabled && Boolean(env?.GEMINI_API_KEY) && !geminiCooling && !geminiBudgetReached
    : provider === "groq" ? settings.groq_enabled && Boolean(env?.GROQ_API_KEY) && !groqCooling
    : Boolean(env?.AI?.run));
}

// نگهبان هزینه ساعتی FableAI: ۸ دی ۱۴۰۵ در ۳۶ دقیقه ۱۸۷ فراخوان و
// برآورد ۵۸٫۶۲ دلار ثبت شد و سقف ۵۰ دلاری درگاه خورد. اگر برآورد
// ثبت‌شده یک ساعت گذشته از سقف ساعتی گذشت، مسیر FableAI در این
// فراخوان کنار می‌رود و جایگزین (Gemini/Workers AI) کار می‌کند؛
// تولید متوقف نمی‌شود و سقف درگاه دوباره در چند دقیقه خورده نمی‌شود.
export function fableAiHourlyCapUsd(env = {}) {
  return Number(env.FABLEAI_HOURLY_ESTIMATED_CAP_USD) > 0 ? Number(env.FABLEAI_HOURLY_ESTIMATED_CAP_USD) : 3;
}
export async function fableAiHourlyEstimatedCostUsd(env, reservation = null) {
  if (!env?.DB?.prepare) return 0;
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  if (!reservation) {
    const row = await env.DB.prepare(
      "SELECT COALESCE(SUM(CAST(json_extract(details_json,'$.estimated_cost_usd') AS REAL)),0) cost FROM audit_logs WHERE action IN ('ai_usage_recorded','ai_usage_failed','ai_usage_reserved') AND json_extract(details_json,'$.provider')='fableai' AND created_at>=?"
    ).bind(since).first();
    return Number(row?.cost || 0);
  }
  // پذیرش دسته موازی ترتیبی است: هر رزرو فقط مصرف ثبت‌شده/شکست و
  // رزروهای پیش از خودش (با شکست تساوی شناسه) را می‌بیند؛ پس فراخوان‌های
  // داخل سقف پذیرفته و بقیه پیش از ارسال بسته می‌شوند، نه همه‌یا‌هیچ.
  const statement = env.DB.prepare(
    "SELECT id, action, CAST(json_extract(details_json,'$.estimated_cost_usd') AS REAL) cost, CAST(json_extract(details_json,'$.reserved_at_ms') AS INTEGER) reserved_at_ms FROM audit_logs WHERE action IN ('ai_usage_recorded','ai_usage_failed','ai_usage_reserved') AND json_extract(details_json,'$.provider')='fableai' AND created_at>=?"
  ).bind(since);
  if (typeof statement.all !== "function") return fableAiHourlyEstimatedCostUsd(env);
  const rows = await statement.all();
  let total = 0;
  for (const row of rows?.results || []) {
    if (row.action === "ai_usage_reserved") {
      const at = Number(row.reserved_at_ms || 0);
      if (at > reservation.reservedAtMs || (at === reservation.reservedAtMs && String(row.id) > reservation.id)) continue;
    }
    total += Number(row.cost || 0);
  }
  return total;
}
export async function fableAiHourlyBudgetExceeded(env) {
  if (!env?.DB?.prepare) return false;
  try {
    return await fableAiHourlyEstimatedCostUsd(env) >= fableAiHourlyCapUsd(env);
  } catch {
    // نگهبان پول هنگام خطای پایگاه داده بسته می‌ماند، نه باز: اگر مصرف
    // قابل خواندن نیست، مسیر پولی کنار می‌رود و جایگزین کار می‌کند.
    return true;
  }
}
// هشدار نگهبان ساعتی: آیکون پنل و ایمیل (با حذف تکرار ۲۴ساعته خود
// recordAiCapAlert). اگر هشدار تازه‌ای برای همین مسیر هست، دوباره ثبت
// نمی‌شود تا زمان آخرین خطا و خنک‌سازی سقف بی‌نهایت جلو نیفتد.
async function recordHourlyGuardAlert(env, task) {
  try {
    const row = await env.DB.prepare("SELECT last_seen_at FROM ai_provider_alerts WHERE provider='fableai'").first();
    const last = row?.last_seen_at ? new Date(row.last_seen_at).getTime() : 0;
    if (Number.isFinite(last) && last > 0 && Date.now() - last < FABLEAI_CAP_COOLDOWN_MS) return;
  } catch { return; }
  await recordAiCapAlert(env, { provider: "fableai", kind: "cap", task,
    error: "نگهبان هزینه ساعتی FableAI فعال شد: برآورد مصرف یک ساعت گذشته به سقف " + fableAiHourlyCapUsd(env) + " دلار رسید و مسیر پولی موقتاً کنار رفت.",
    fallbackState: "تولید با مسیر جایگزین (Gemini/Workers AI) ادامه دارد؛ سقف درگاه بالا برده نشده است." });
}

async function runFableAI(env, system, user, { temperature, maxOutputTokens, model, timeoutMs, image }) {
  const apiKey = env?.FABLEAI_API_KEY;
  if (!apiKey) throw new Error("کلید FableAI در Secrets تنظیمات Worker ثبت نشده است.");
  const baseUrl = clean(env.FABLEAI_BASE_URL, 200).replace(/\/+$/, "") || "https://api.fableaiapi.com";
  const request = () => fetch(baseUrl + "/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: maxOutputTokens, temperature, system: String(system || ""), messages: [{ role: "user", content: image
      ? [{ type: "image", source: { type: "base64", media_type: image.mime, data: image.data } }, { type: "text", text: String(user || "") }]
      : String(user || "") }] }),
    signal: AbortSignal.timeout(timeoutMs)
  });
  // مسیر پولی هرگز در همان فراخوان دوباره تلاش نمی‌شود: تکرار ۴۲۹/۵xx
  // درخواست و احتمال هزینه را دو برابر می‌کرد؛ خطا به جایگزین می‌رسد و
  // در نگهبان ساعتی شمرده می‌شود.
  const response = await request();
  if (!response.ok) throw new Error("FableAI پاسخ " + response.status + " داد: " + clean(await response.text(), 350));
  const data = await response.json();
  const content = (data.content || []).filter((part) => part?.type === "text").map((part) => part.text || "").join("").trim();
  if (!content) throw new Error("پاسخ FableAI فاقد متن قابل‌خواندن است.");
  return { value: parseJsonText(content), model: "fableai:" + (data.model || model), provider: "fableai", finishReason: data.stop_reason || null, usage: data.usage || null };
}

// نگهبان پول مشترک هر دو مسیر متنی و بصری: خنک‌سازی سقف و سقف ساعتی
// حتی وقتی FableAI تنها نامزد است اعمال می‌شود؛ پیش‌تر شرط «نامزد دوم
// وجود داشته باشد» یعنی با خاموش/سهمیه‌تمام Gemini، مسیر پولی بی‌سقف بود.
async function applyFableMoneyGuards(env, candidates, task) {
  if (!candidates.includes("fableai")) return { candidates, blockedReason: null };
  if (await fableAiCapCoolingDown(env)) {
    return { candidates: candidates.filter((provider) => provider !== "fableai"),
      blockedReason: "مسیر FableAI پس از خطای سقف در خنک‌سازی یک‌ساعته است" };
  }
  if (await fableAiHourlyBudgetExceeded(env)) {
    await recordHourlyGuardAlert(env, task);
    return { candidates: candidates.filter((provider) => provider !== "fableai"),
      blockedReason: "نگهبان هزینه ساعتی FableAI (سقف " + fableAiHourlyCapUsd(env) + " دلار) فعال است" };
  }
  return { candidates, blockedReason: null };
}
async function attemptProvider(env, { provider, task, primary, model, system, user, image = null, maxOutputTokens, context = {} }, run) {
  const estimate = provider === "fableai"
    ? estimateFableAiCostUsd({ system, user, image, maxOutputTokens, model })
    : provider === "qwen" ? estimateQwenCostUsd(env, { system, user, maxOutputTokens, model }) : null;
  const startedAtMs = Date.now();
  let reservation = null;
  if (provider === "fableai" && env?.DB?.prepare) {
    reservation = await reserveFableAiSpend(env, task, model, estimate);
    // بازبینی پس از رزرو: جمع رزروهای موازی و مصرف ثبت‌شده، با احتساب
    // رزرو همین فراخوان، نباید از سقف ساعتی بگذرد؛ وگرنه این فراخوان
    // پیش از ارسال کنار می‌رود و رزروش آزاد می‌شود. شرط قبلی
    // (total - estimate) یک فراخوان اضافه از سقف رد می‌کرد و دسته
    // موازی بررسی بصری می‌توانست نگهبان را بشکند.
    let total = null;
    try { total = await fableAiHourlyEstimatedCostUsd(env, reservation); } catch { total = null; }
    if (total === null || total > fableAiHourlyCapUsd(env)) {
      await releaseFableAiReservation(env, reservation?.id);
      await recordHourlyGuardAlert(env, task);
      const error = new Error("نگهبان هزینه ساعتی FableAI فعال است و فراخوان پولی ارسال نشد.");
      error.code = "FABLEAI_HOURLY_GUARD";
      throw error;
    }
  }
  try {
    const result = await run();
    await recordAiUsage(env, result, task, primary, estimate, context, Date.now() - startedAtMs);
    await releaseFableAiReservation(env, reservation?.id);
    await clearAiCapAlert(env, provider);
    if (provider === "fableai") await checkAiSpendThreshold(env);
    return result;
  } catch (error) {
    await recordAiFailure(env, provider, task, primary, model, estimate, error, context);
    await releaseFableAiReservation(env, reservation?.id);
    throw error;
  }
}
export async function runEditorialJson(env, system, user, options = {}) {
  const temperature = Number.isFinite(Number(options.temperature)) ? Number(options.temperature) : 0.1;
  const maxOutputTokens = Math.max(128, Math.min(Number(options.maxOutputTokens) || 4096, 16384));
  const timeoutMs = Math.max(5000, Math.min(Number(options.timeoutMs) || (options.task === "analysis" ? 110000 : 45000), 120000));
  const task = ["writing", "analysis", "radar", "translation"].includes(options.task) ? options.task : "default";
  const fableModel = clean(task === "analysis" ? env.FABLEAI_ANALYSIS_MODEL : task === "writing" ? env.FABLEAI_WRITING_MODEL : env.FABLEAI_DEFAULT_MODEL, 120) ||
    (task === "analysis" ? "claude-opus-5-6" : task === "writing" ? "claude-sonnet-5-6" : "claude-haiku-5-5");
  const cloudflareModel = clean(task === "default" ? env.AI_TEXT_MODEL : env.AI_WRITING_MODEL, 120) || "@cf/zai-org/glm-4.7-flash";
  const geminiModel = task === "radar"
    ? clean(env.GEMINI_RADAR_MODEL, 100) || GEMINI_DEFAULT_MODEL
    : clean(env.GEMINI_MODEL, 100) || GEMINI_DEFAULT_MODEL;
  const groqModel = clean(env.GROQ_MODEL, 100) || GROQ_DEFAULT_MODEL;
  const qwenModel = task === "analysis" ? clean(env.QWEN_ANALYSIS_MODEL, 100) || clean(env.QWEN_WRITING_MODEL, 100) || QWEN_WRITING_MODEL
    : task === "writing" ? clean(env.QWEN_WRITING_MODEL, 100) || QWEN_WRITING_MODEL
    : clean(env.QWEN_MODEL, 100) || QWEN_LIGHT_MODEL;
  const mistralModel = task === "writing" || task === "analysis"
    ? clean(env.MISTRAL_WRITING_MODEL, 100) || MISTRAL_WRITING_MODEL
    : clean(env.MISTRAL_MODEL, 100) || MISTRAL_LIGHT_MODEL;
  const openRouterModel = openRouterFreeModel(env);
  const context = aiContextDetails(env, options);
  const settings = await providerSettings(env);
  const manualClaude = manualClaudeSelected(options);
  // مسیر خودکار: Gemini 3.6 ← Groq ← Workers AI. Claude فقط انتخاب
  // دستی صریح همان مورد است و در آن حالت تنها نامزد است تا انتخاب
  // شهرام بی‌صدا به مسیر دیگری نرود؛ نگهبان پول همچنان اعمال می‌شود.
  let candidates = manualClaude
    ? (settings.claude_enabled && Boolean(env?.FABLEAI_API_KEY) ? ["fableai"] : [])
    : await automaticCandidates(env, settings, { task });
  if (task === "analysis" || !groqInputFits(system, user)) candidates = candidates.filter((provider) => provider !== "groq");
  const guarded = await applyFableMoneyGuards(env, candidates, task);
  candidates = guarded.candidates;
  const errors = guarded.blockedReason ? ["fableai: " + guarded.blockedReason] : [];
  if (manualClaude && !candidates.length && !errors.length) errors.push("fableai: Claude انتخابی در پنل خاموش است یا کلیدش ثبت نشده است.");
  for (const provider of candidates) {
    try {
      const model = provider === "cloudflare" ? cloudflareModel : provider === "gemini" ? geminiModel : provider === "groq" ? groqModel : provider === "qwen" ? qwenModel
        : provider === "mistral" ? mistralModel : provider === "openrouter" ? openRouterModel : fableModel;
      return await attemptProvider(env, { provider, task, primary: candidates[0], model, system, user, maxOutputTokens, context }, () =>
        provider === "cloudflare"
          ? runCloudflare(env, system, user, { temperature, maxOutputTokens, model, timeoutMs, task })
          : provider === "qwen"
          ? runQwen(env, system, user, { temperature, maxOutputTokens, model, timeoutMs })
          : provider === "mistral"
          ? runOpenAiCompatible({ label: "Mistral", provider, baseUrl: MISTRAL_BASE_URL, apiKey: env.MISTRAL_API_KEY, model, system, user, temperature, maxOutputTokens, timeoutMs })
          : provider === "openrouter"
          // مدل‌های رایگان OpenRouter همه حالت JSON را نمی‌پذیرند؛ قالب از خود دستور می‌آید.
          ? runOpenAiCompatible({ label: "OpenRouter", provider, baseUrl: OPENROUTER_BASE_URL, apiKey: env.OPENROUTER_API_KEY, model, system, user, temperature, maxOutputTokens, timeoutMs, jsonMode: false })
          : provider === "gemini"
          ? runGemini(env, system, user, { temperature, maxOutputTokens, model, timeoutMs })
          : provider === "groq"
          ? runGroq(env, system, user, { temperature, maxOutputTokens: groqMaxOutputTokens(task, maxOutputTokens), model, timeoutMs })
          : runFableAI(env, system, user, { temperature, maxOutputTokens, model, timeoutMs }));
    } catch (error) {
      errors.push(provider + ": " + clean(error?.message, 400));
      if (error?.code !== "FABLEAI_HOURLY_GUARD" && (classifyAiCapError(error) || isKeyedRouteConfigError(provider, error))) {
        const rest = candidates.slice(candidates.indexOf(provider) + 1);
        const perMinute = isPerMinuteRateLimit(error);
        await recordAiCapAlert(env, { provider, kind: perMinute ? "rate_minute" : "cap", suppressEmail: perMinute, task, error: error?.message,
          fallbackState: rest.length ? "تولید با مسیر جایگزین (" + rest.join("، ") + ") ادامه دارد." : "مسیر جایگزینی نمانده و تولید متوقف است." });
      }
    }
  }
  throw new Error("همه مسیرهای هوش مصنوعی ناموفق بودند. " + errors.join("؛ "));
}

// بررسی تصویر: Gemini 3.6 ← Groq ← Workers AI Qwen 3.8.
// داده واقعی D1 (۲۵ و ۲۸ دسامبر ۲۰۲۶): ۲۱ بررسی تصویر با Claude حدود
// ۴۵٫۶ دلار، یعنی ۴۹ درصد کل هزینه، خرج برداشت (میانگین ۱۶۸ هزار توکن
// ورودی و ۲٫۱۷ دلار برای هر عکس). بررسی تصویر دیگر هرگز به مسیر پولی
// Claude نمی‌رود، حتی وقتی برای متن همان خبر Claude دستی انتخاب شده باشد.
export async function runVisionJson(env, system, user, image, options = {}) {
  const { maxOutputTokens = 500, timeoutMs = 8000 } = options;
  const settings = await providerSettings(env);
  const manualClaude = false;
  const context = aiContextDetails(env, options);
  let candidates = await automaticCandidates(env, settings, { vision: true });
  const guarded = await applyFableMoneyGuards(env, candidates, "vision");
  candidates = guarded.candidates;
  const errors = guarded.blockedReason ? ["fableai: " + guarded.blockedReason] : [];
  if (manualClaude && !candidates.length && !errors.length) errors.push("fableai: Claude انتخابی در پنل خاموش است یا کلیدش ثبت نشده است.");
  for (const provider of candidates) {
    try {
      const model = provider === "fableai"
        ? clean(env.FABLEAI_WRITING_MODEL, 120) || "claude-sonnet-5-6"
        : provider === "groq" ? clean(env.GROQ_MODEL, 100) || GROQ_DEFAULT_MODEL
        : provider === "cloudflare" ? clean(env.AI_VISION_MODEL, 120) || "@cf/qwen/qwen3.8-27b"
        : GEMINI_DEFAULT_MODEL;
      return await attemptProvider(env, { provider, task: "vision", primary: candidates[0], model, system, user, image, maxOutputTokens, context }, () =>
        provider === "fableai"
          ? runFableAI(env, system, user, { temperature: 0, maxOutputTokens, model, timeoutMs, image })
          : provider === "groq"
          ? runGroq(env, system, user, { temperature: 0, maxOutputTokens: groqMaxOutputTokens("vision", maxOutputTokens), model, timeoutMs, image })
          : provider === "cloudflare"
          ? runCloudflareVision(env, system, user, { maxOutputTokens, model, timeoutMs, image })
          : runGemini(env, system, user, { temperature: 0, maxOutputTokens, model, timeoutMs, image }));
    } catch (error) {
      errors.push(provider + ": " + clean(error?.message, 180));
      if (error?.code !== "FABLEAI_HOURLY_GUARD" && classifyAiCapError(error)) {
        const rest = candidates.slice(candidates.indexOf(provider) + 1);
        const perMinute = isPerMinuteRateLimit(error);
        await recordAiCapAlert(env, { provider, kind: perMinute ? "rate_minute" : "cap", suppressEmail: perMinute, task: "vision", error: error?.message,
          fallbackState: rest.length ? "بررسی تصویر با مسیر جایگزین (" + rest.join("، ") + ") ادامه دارد." : "بررسی تصویر مسیر جایگزین ندارد و متوقف است." });
      }
    }
  }
  throw new Error("بررسی تصویر با موتورهای فعال ناموفق بود. " + errors.join("؛ "));
}
