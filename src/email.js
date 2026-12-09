const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: JSON_HEADERS });
const enc = new TextEncoder();
const decode = value => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)), c => c.charCodeAt(0));

async function actorFor(request, env) {
  if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) return null;
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const parts = auth.slice(7).split(".");
  if (parts.length !== 3) return null;
  try {
    const key = await crypto.subtle.importKey("raw", enc.encode(env.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify("HMAC", key, decode(parts[2]), enc.encode(parts[0] + "." + parts[1]));
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(decode(parts[1])));
    if (!payload.sub || !Number.isFinite(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    const user = await env.DB.prepare("SELECT id,display_name,email,status FROM users WHERE id=?").bind(payload.sub).first();
    if (!user || user.status !== "active") return null;
    const roles = await env.DB.prepare("SELECT r.code FROM roles r JOIN user_roles ur ON ur.role_id=r.id WHERE ur.user_id=?").bind(user.id).all();
    return { ...user, roles: (roles.results || []).map(row => row.code) };
  } catch {
    return null;
  }
}

async function sendViaResend(env, { to, subject, text, html }) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) throw new Error("پیکربندی سرویس ایمیل کامل نیست.");
  const payload = { from: env.EMAIL_FROM, to: [to], subject, text };
  if (html) payload.html = html;
  if (env.EMAIL_REPLY_TO) payload.reply_to = env.EMAIL_REPLY_TO;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "authorization": "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.id) {
    console.error("Fasl3 email provider rejected request", { status: response.status, name: result.name || null });
    throw new Error("سرویس ارسال ایمیل درخواست را نپذیرفت.");
  }
  return { id: result.id };
}

export async function emailFetch(request, env) {
  const path = new URL(request.url).pathname;
  if (path !== "/api/email/status" && path !== "/api/email/test") return json({ error: "مسیر یافت نشد." }, 404);
  if (!env.DB) return json({ error: "پایگاه داده در دسترس نیست." }, 503);
  const actor = await actorFor(request, env);
  if (!actor) return json({ error: "برای دسترسی باید وارد شوید." }, 401);
  if (!actor.roles.includes("admin")) return json({ error: "این عملیات فقط در اختیار مدیر ارشد سامانه است." }, 403);

  if (path === "/api/email/status" && request.method === "GET") {
    return json({
      authenticated: true,
      provider: "Resend",
      api_key_configured: Boolean(env.RESEND_API_KEY),
      sender_configured: Boolean(env.EMAIL_FROM),
      reply_to_configured: Boolean(env.EMAIL_REPLY_TO),
      invitations_enabled: false,
      test_recipient: actor.email
    });
  }

  if (path === "/api/email/test" && request.method === "POST") {
    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return json({
      error: "برای فعال‌سازی ارسال، کلید RESEND_API_KEY و نشانی تأییدشده EMAIL_FROM باید در تنظیمات امن Worker ثبت شوند.",
      api_key_configured: Boolean(env.RESEND_API_KEY),
      sender_configured: Boolean(env.EMAIL_FROM)
    }, 503);
    try {
      const result = await sendViaResend(env, {
        to: actor.email,
        subject: "آزمون فنی ارسال ایمیل | فصل سوم",
        text: "سلام\n\nاین پیام صرفاً برای آزمون فنی سرویس ارسال ایمیل سامانه فصل سوم ارسال شده است.\n\nدر این مرحله هیچ دعوت‌نامه‌ای برای اعضا ارسال نشده است.\n\nفصل سوم"
      });
      return json({ ok: true, recipient: actor.email, provider_message_id: result.id });
    } catch (error) {
      return json({ error: error.message || "ارسال آزمایشی ناموفق بود." }, 502);
    }
  }
  return json({ error: "روش درخواست پشتیبانی نمی‌شود." }, 405);
}
