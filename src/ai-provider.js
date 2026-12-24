// Shared AI provider for editorial text and radar JSON tasks.
// Cloudflare Workers AI is primary; Gemini is a compatibility fallback.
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
  const choice = result?.choices?.[0];
  const content = choice?.message?.content ?? choice?.text;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map((part) => part?.text || "").join("");
  return "";
}

async function runCloudflare(env, system, user, { temperature, maxOutputTokens, model, timeoutMs }) {
  if (!env?.AI?.run) throw new Error("اتصال Workers AI از طریق binding با نام AI در دسترس نیست.");
  let timeout;
  let result;
  try {
    result = await Promise.race([
      env.AI.run(model, {
        messages: [
          { role: "system", content: String(system || "") },
          { role: "user", content: String(user || "") }
        ],
        temperature,
        max_tokens: maxOutputTokens
      }),
      new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error("مهلت پاسخ Cloudflare AI به پایان رسید.")), timeoutMs);
      })
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
  const content = cloudflareText(result);
  if (!content) throw new Error("پاسخ Workers AI فاقد متن قابل‌خواندن است.");
  return { value: parseJsonText(content), model: "cloudflare:" + model, provider: "cloudflare" };
}

async function runGemini(env, system, user, { temperature, maxOutputTokens, model, timeoutMs }) {
  const apiKey = env?.GEMINI_API_KEY;
  if (!apiKey) throw new Error("کلید Gemini برای مسیر جایگزین در تنظیمات امن Worker ثبت نشده است.");
  const candidate = clean(model || env.GEMINI_MODEL, 100) || "gemini-3.5-flash-lite";
  const request = () => fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(candidate) + ":generateContent",
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: String(system || "") }] },
        contents: [{ role: "user", parts: [{ text: String(user || "") }] }],
        generationConfig: { temperature, maxOutputTokens, responseMimeType: "application/json" }
      }),
      signal: AbortSignal.timeout(timeoutMs)
    }
  );
  let response = await request();
  if ([429, 500, 502, 503, 504].includes(response.status)) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    response = await request();
  }
  if (!response.ok) throw new Error("Gemini پاسخ " + response.status + " داد: " + clean(await response.text(), 400));
  const data = await response.json();
  const content = (data.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join("").trim();
  if (!content) throw new Error("پاسخ Gemini فاقد متن قابل‌خواندن است.");
  return {
    value: parseJsonText(content),
    model: "gemini:" + candidate,
    provider: "gemini",
    finishReason: data.candidates?.[0]?.finishReason || null
  };
}

export async function runEditorialJson(env, system, user, options = {}) {
  const temperature = Number.isFinite(Number(options.temperature)) ? Number(options.temperature) : 0.1;
  const maxOutputTokens = Math.max(128, Math.min(Number(options.maxOutputTokens) || 4096, 8192));
  const timeoutMs = Math.max(5000, Math.min(Number(options.timeoutMs) || 45000, 60000));
  const task = options.task === "writing" ? "writing" : "default";
  const cloudflareModel = clean(
    task === "writing" ? env.AI_WRITING_MODEL : env.AI_TEXT_MODEL,
    120
  ) || "@cf/zai-org/glm-4.7-flash";
  const geminiModel = clean(options.geminiModel || env.GEMINI_MODEL, 100) || "gemini-3.5-flash-lite";
  const primary = clean(env.AI_PROVIDER, 30).toLowerCase() || "cloudflare";
  const fallback = clean(env.AI_FALLBACK_PROVIDER, 30).toLowerCase() || "gemini";
  let primaryError = null;

  if (primary === "cloudflare") {
    try {
      return await runCloudflare(env, system, user, { temperature, maxOutputTokens, model: cloudflareModel, timeoutMs });
    } catch (error) {
      primaryError = error;
      console.warn("Cloudflare AI failed; trying configured fallback.", clean(error?.message, 220));
    }
  }

  if (fallback === "gemini" || primary !== "cloudflare") {
    try {
      return await runGemini(env, system, user, { temperature, maxOutputTokens, model: geminiModel, timeoutMs });
    } catch (fallbackError) {
      if (primaryError) {
        throw new Error("Cloudflare AI و مسیر جایگزین Gemini هر دو ناموفق بودند. Cloudflare: " +
          clean(primaryError?.message, 220) + "؛ Gemini: " + clean(fallbackError?.message, 220));
      }
      throw fallbackError;
    }
  }
  if (primaryError) throw primaryError;
  throw new Error("هیچ ارائه‌دهنده هوش مصنوعی فعالی تنظیم نشده است.");
}
