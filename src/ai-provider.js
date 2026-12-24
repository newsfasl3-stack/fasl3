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
  return { value: parseJsonText(content), model: "cloudflare:" + model, provider: "cloudflare" };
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
  return { value: parseJsonText(content), model: "fableai:" + (data.model || model), provider: "fableai", finishReason: data.stop_reason || null };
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
  return { value: parseJsonText(content), model: "gemini:" + candidate, provider: "gemini", finishReason: data.candidates?.[0]?.finishReason || null };
}
export async function runEditorialJson(env, system, user, options = {}) {
  const temperature = Number.isFinite(Number(options.temperature)) ? Number(options.temperature) : 0.1;
  const maxOutputTokens = Math.max(128, Math.min(Number(options.maxOutputTokens) || 4096, 16384));
  const timeoutMs = Math.max(5000, Math.min(Number(options.timeoutMs) || (options.task === "analysis" ? 110000 : 45000), 120000));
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
      if (provider === "fableai") return await runFableAI(env, system, user, { temperature, maxOutputTokens, model: fableModel, timeoutMs });
      if (provider === "cloudflare") return await runCloudflare(env, system, user, { temperature, maxOutputTokens, model: cloudflareModel, timeoutMs });
      if (provider === "gemini") return await runGemini(env, system, user, { temperature, maxOutputTokens, model: geminiModel, timeoutMs });
    } catch (error) {
      errors.push(provider + ": " + clean(error?.message, 220));
      console.warn("AI provider failed; trying next configured fallback.", provider, clean(error?.message, 220));
    }
  }
  throw new Error("همه مسیرهای هوش مصنوعی ناموفق بودند. " + errors.join("؛ "));
}
