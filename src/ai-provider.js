// Shared AI provider for editorial text and radar JSON tasks.
// FableAI (Claude) is primary; Workers AI is the only permitted fallback.
const clean = (value, max = 500) => String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
function parseJsonText(raw) {
  const value = String(raw || "").trim();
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
async function recordAiUsage(env, result, task, primary) {
  if (!env?.DB?.prepare) return;
  try {
    const usage = result?.usage || {};
    const numberOrNull = (value) => value !== undefined && value !== null && Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : null;
    const inputTokens = numberOrNull(usage.input_tokens), outputTokens = numberOrNull(usage.output_tokens);
    const cacheCreate = numberOrNull(usage.cache_creation_input_tokens) ?? 0, cacheRead = numberOrNull(usage.cache_read_input_tokens) ?? 0;
    const rawModel = String(result?.model || "unknown"), model = rawModel.replace(/^fableai:/, "");
    const provider = String(result?.provider || "unknown"), rate = provider === "fableai" ? FABLEAI_PRICE_PER_MILLION[model] : null;
    const cost = rate !== undefined && rate !== null && inputTokens !== null && outputTokens !== null
      ? ((inputTokens + outputTokens + cacheCreate + cacheRead) * rate / 1000000) : null;
    const id = crypto.randomUUID();
    const details = {
      provider, model, task, fallback_used: provider !== primary,
      input_tokens: inputTokens, output_tokens: outputTokens,
      cache_creation_input_tokens: cacheCreate, cache_read_input_tokens: cacheRead,
      total_tokens: inputTokens === null || outputTokens === null ? null : inputTokens + outputTokens + cacheCreate + cacheRead,
      estimated_cost_usd: cost, price_per_million_usd: rate ?? null,
      cost_basis: rate == null ? null : "FableAI published per-million rate; input/output/cache at same rate; excludes fixed per-request overhead",
      usage_available: inputTokens !== null && outputTokens !== null
    };
    await env.DB.prepare("INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES (?, NULL, ?, ?, ?, ?)")
      .bind(id, "ai_usage_recorded", "ai_request", id, JSON.stringify(details)).run();
  } catch (error) { console.warn("AI usage audit logging failed; generation continues.", clean(error?.message, 180)); }
}

async function runCloudflare(env, system, user, { temperature, maxOutputTokens, model, timeoutMs }) {
  if (!env?.AI?.run) throw new Error("اتصال Workers AI از طریق binding با نام AI در دسترس نیست.");
  let timeout, result;
  try {
    result = await Promise.race([
      env.AI.run(model, { messages: [{ role: "system", content: String(system || "") }, { role: "user", content: String(user || "") }], temperature, max_tokens: maxOutputTokens }),
      new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error("مهلت پاسخ Cloudflare AI به پایان رسید.")), timeoutMs); })
    ]);
  } finally { if (timeout) clearTimeout(timeout); }
  const content = cloudflareText(result);
  if (!content) throw new Error("پاسخ Workers AI فاقد متن قابل‌خواندن است.");
  return { value: parseJsonText(content), model: "cloudflare:" + model, provider: "cloudflare", usage: result?.usage || null };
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
  let response = await request();
  // خطای گذرا فقط یک بار دوباره تلاش می‌شود.
  if (!response.ok && [429, 500, 502, 503, 504].includes(response.status) && !image) response = await request();
  if (!response.ok) throw new Error("FableAI پاسخ " + response.status + " داد: " + clean(await response.text(), 350));
  const data = await response.json();
  const content = (data.content || []).filter((part) => part?.type === "text").map((part) => part.text || "").join("").trim();
  if (!content) throw new Error("پاسخ FableAI فاقد متن قابل‌خواندن است.");
  return { value: parseJsonText(content), model: "fableai:" + (data.model || model), provider: "fableai", finishReason: data.stop_reason || null, usage: data.usage || null };
}
export async function runEditorialJson(env, system, user, options = {}) {
  const temperature = Number.isFinite(Number(options.temperature)) ? Number(options.temperature) : 0.1;
  const maxOutputTokens = Math.max(128, Math.min(Number(options.maxOutputTokens) || 4096, 16384));
  const timeoutMs = Math.max(5000, Math.min(Number(options.timeoutMs) || (options.task === "analysis" ? 110000 : 45000), 120000));
  const task = ["writing", "analysis"].includes(options.task) ? options.task : "default";
  const fableModel = clean(task === "analysis" ? env.FABLEAI_ANALYSIS_MODEL : task === "writing" ? env.FABLEAI_WRITING_MODEL : env.FABLEAI_DEFAULT_MODEL, 120) ||
    (task === "analysis" ? "claude-opus-5-6" : "claude-sonnet-5-6");
  const cloudflareModel = clean(task === "default" ? env.AI_TEXT_MODEL : env.AI_WRITING_MODEL, 120) || "@cf/zai-org/glm-4.7-flash";
  const configuredPrimary = clean(env.AI_PROVIDER, 30).toLowerCase() || "fableai";
  const configuredFallback = clean(env.AI_FALLBACK_PROVIDER, 30).toLowerCase() || "cloudflare";
  // Gemini is intentionally disabled for Fasl3, regardless of Worker environment settings.
  const primary = configuredPrimary === "gemini" ? "fableai" : configuredPrimary;
  const fallback = configuredFallback === "gemini" ? "cloudflare" : configuredFallback;
  const errors = [];
  const providers = [...new Set([primary, fallback])].filter((provider) => provider !== "gemini");
  for (const provider of providers) {
    try {
      let result = null;
      if (provider === "fableai") result = await runFableAI(env, system, user, { temperature, maxOutputTokens, model: fableModel, timeoutMs });
      else if (provider === "cloudflare") result = await runCloudflare(env, system, user, { temperature, maxOutputTokens, model: cloudflareModel, timeoutMs });
      if (result) { await recordAiUsage(env, result, task, primary); return result; }
    } catch (error) {
      errors.push(provider + ": " + clean(error?.message, 220));
      console.warn("AI provider failed; trying next configured fallback.", provider, clean(error?.message, 220));
    }
  }
  throw new Error("همه مسیرهای هوش مصنوعی ناموفق بودند. " + errors.join("؛ "));
}

// بررسی تصویر فقط با Claude؛ جایگزین متنی Workers AI تصویر را نمی‌بیند.
export async function runVisionJson(env, system, user, image, { maxOutputTokens = 500, timeoutMs = 8000 } = {}) {
  const model = clean(env.FABLEAI_WRITING_MODEL, 120) || "claude-sonnet-5-6";
  const result = await runFableAI(env, system, user, { temperature: 0, maxOutputTokens, model, timeoutMs, image });
  await recordAiUsage(env, result, "vision", "fableai");
  return result;
}
