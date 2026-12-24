// Shared AI provider for editorial text and radar JSON tasks.
// FableAI (Claude) is primary; Workers AI and Gemini are automatic fallbacks.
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
  return { value: parseJsonText(content), model: "cloudflare:" + model, provider: "cloudflare", usage: result?.usage || result?.token_usage || null };
}
async function runFableAI(env, system, user, { temperature, maxOutputTokens, model, timeoutMs }) {
  const apiKey = env?.FABLEAI_API_KEY;
  if (!apiKey) throw new Error("کلید FableAI در Secrets تنظیمات Worker ثبت نشده است.");
  const baseUrl = clean(env.FABLEAI_BASE_URL, 200).replace(/\/+$/, "") || "https://api.fableaiapi.com";
  const response = await fetch(baseUrl + "/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: maxOutputTokens, temperature, system: String(system || ""), messages: [{ role: "user", content: String(user || "") }] }),
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!response.ok) throw new Error("FableAI پاسخ " + response.status + " داد: " + clean(await response.text(), 350));
  const data = await response.json();
  const content = (data.content || []).filter((part) => part?.type === "text").map((part) => part.text || "").join("").trim();
  if (!content) throw new Error("پاسخ FableAI فاقد متن قابل‌خواندن است.");
  return { value: parseJsonText(content), model: "fableai:" + (data.model || model), provider: "fableai", usage: data.usage || null, finishReason: data.stop_reason || null };
}
async function runGemini(env, system, user, { temperature, maxOutputTokens, model, timeoutMs }) {
  const apiKey = env?.GEMINI_API_KEY;
  if (!apiKey) throw new Error("کلید Gemini برای مسیر جایگزین در تنظیمات امن Worker ثبت نشده است.");
  const candidate = clean(model || env.GEMINI_MODEL, 100) || "gemini-3.5-flash-lite";
  const request = () => fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(candidate) + ":generateContent", {
    method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: String(system || "") }] }, contents: [{ role: "user", parts: [{ text: String(user || "") }] }], generationConfig: { temperature, maxOutputTokens, responseMimeType: "application/json" } }),
    signal: AbortSignal.timeout(timeoutMs)
  });
  let response = await request();
  if ([429, 500, 502, 503, 504].includes(response.status)) { await new Promise((resolve) => setTimeout(resolve, 1500)); response = await request(); }
  if (!response.ok) throw new Error("Gemini پاسخ " + response.status + " داد: " + clean(await response.text(), 400));
  const data = await response.json(), content = (data.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join("").trim();
  if (!content) throw new Error("پاسخ Gemini فاقد متن قابل‌خواندن است.");
  return { value: parseJsonText(content), model: "gemini:" + candidate, provider: "gemini", usage: data.usageMetadata || null, finishReason: data.candidates?.[0]?.finishReason || null };
}
async function recordAIUsage(env, result, task) {
  try {
    if (!env?.DB?.prepare || !result) return;
    const usage = result.usage || {};
    const inputTokens = Number(usage.input_tokens ?? usage.prompt_tokens ?? usage.promptTokenCount ?? usage.inputTokens ?? 0) || 0;
    const outputTokens = Number(usage.output_tokens ?? usage.completion_tokens ?? usage.candidatesTokenCount ?? usage.outputTokens ?? 0) || 0;
    const model = String(result.model || "unknown").slice(0, 180);
    const provider = String(result.provider || "unknown").slice(0, 40);
    const modelKey = model.toLowerCase();
    let inputRate = 0, outputRate = 0;
    if (provider === "fableai") {
      const rateKey = modelKey.includes("opus") ? "OPUS" : modelKey.includes("sonnet") ? "SONNET" : "HAIKU";
      inputRate = Number(env["FABLEAI_" + rateKey + "_INPUT_USD_PER_MILLION"] || 0);
      outputRate = Number(env["FABLEAI_" + rateKey + "_OUTPUT_USD_PER_MILLION"] || 0);
    }
    const estimatedCost = inputTokens + outputTokens > 0 && (inputRate > 0 || outputRate > 0)
      ? (inputTokens * inputRate + outputTokens * outputRate) / 1000000 : null;
    const details = { provider, model, task, input_tokens: inputTokens, output_tokens: outputTokens,
      estimated_cost_usd: estimatedCost, cost_basis: estimatedCost === null ? "usage_only_rate_unconfigured" : "configured_token_rates",
      recorded_at: new Date().toISOString() };
    await env.DB.prepare("INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES (?, NULL, 'ai_usage_recorded', 'ai_usage', ?, ?)")
      .bind(crypto.randomUUID(), crypto.randomUUID(), JSON.stringify(details)).run();
  } catch (error) {
    console.warn("AI usage telemetry could not be recorded:", String(error?.message || error).slice(0, 180));
  }
}

export async function runEditorialJson(env, system, user, options = {}) {
  const temperature = Number.isFinite(Number(options.temperature)) ? Number(options.temperature) : 0.1;
  const maxOutputTokens = Math.max(128, Math.min(Number(options.maxOutputTokens) || 4096, 8192));
  const timeoutMs = Math.max(5000, Math.min(Number(options.timeoutMs) || 45000, 60000));
  const task = ["writing", "analysis"].includes(options.task) ? options.task : "default";
  const fableModel = clean(task === "analysis" ? env.FABLEAI_ANALYSIS_MODEL : task === "writing" ? env.FABLEAI_WRITING_MODEL : env.FABLEAI_DEFAULT_MODEL, 120) ||
    (task === "analysis" ? "claude-opus-5-6" : task === "writing" ? "claude-sonnet-5-6" : "claude-haiku-5-5");
  const cloudflareModel = clean(task === "default" ? env.AI_TEXT_MODEL : env.AI_WRITING_MODEL, 120) || "@cf/zai-org/glm-4.7-flash";
  const geminiModel = clean(options.geminiModel || env.GEMINI_MODEL, 100) || "gemini-3.5-flash-lite";
  const primary = clean(env.AI_PROVIDER, 30).toLowerCase() || "fableai";
  const fallback = clean(env.AI_FALLBACK_PROVIDER, 30).toLowerCase() || "cloudflare";
  const errors = [];
  const providers = [...new Set([primary, fallback, ...(String(env.AI_DISABLE_GEMINI || "").toLowerCase() === "true" ? [] : ["gemini"])])];
  for (const provider of providers) {
    try {
      let result;
      if (provider === "fableai") result = await runFableAI(env, system, user, { temperature, maxOutputTokens, model: fableModel, timeoutMs });
      else if (provider === "cloudflare") result = await runCloudflare(env, system, user, { temperature, maxOutputTokens, model: cloudflareModel, timeoutMs });
      else if (provider === "gemini") result = await runGemini(env, system, user, { temperature, maxOutputTokens, model: geminiModel, timeoutMs });
      if (result) { await recordAIUsage(env, result, task); return result; }
    } catch (error) {
      errors.push(provider + ": " + clean(error?.message, 220));
      console.warn("AI provider failed; trying next configured fallback.", provider, clean(error?.message, 220));
    }
  }
  throw new Error("همه مسیرهای هوش مصنوعی ناموفق بودند. " + errors.join("؛ "));
}
