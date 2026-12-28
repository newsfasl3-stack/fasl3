// ارسال ایمیل فصل سوم از طریق Resend.
//
// تا وقتی هر دو سرّ RESEND_API_KEY و EMAIL_FROM روی Worker ثبت نشده‌اند و
// دامنه فرستنده در Resend تأیید نشده است، هیچ ایمیلی ارسال نمی‌شود و
// فراخواننده باید پیوند دعوت را به‌صورت قابل‌کپی در پنل نشان دهد.
// مقدار سرّها هرگز در پاسخ، لاگ یا پایگاه داده ثبت نمی‌شود.

const escapeHtml = (value) => String(value ?? "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// دستور مدیر سایت (۲۳ آذر ۱۴۰۵): تا دستور صریح او هیچ ایمیلی ارسال نشود.
// ارسال فقط وقتی ممکن است که پرچم INVITE_EMAIL_SENDING_ENABLED روی Worker
// دقیقاً "true" شده باشد و مدیر در پنل دکمه جداگانه «ارسال ایمیل دعوت» را
// بزند؛ ساخت دعوت یا ساخت پیوند تازه هرگز ایمیل نمی‌فرستد.
export function inviteEmailSendingEnabled(env) {
  return Boolean(env && env.INVITE_EMAIL_SENDING_ENABLED === "true");
}

export function emailConfigured(env) {
  return Boolean(
    env && typeof env.RESEND_API_KEY === "string" && env.RESEND_API_KEY.trim() &&
    typeof env.EMAIL_FROM === "string" && env.EMAIL_FROM.trim()
  );
}

export function buildInviteEmail({ displayName, departmentTitle, roleTitle, inviteUrl, expiresAt }) {
  const name = String(displayName || "").trim();
  const department = String(departmentTitle || "").trim();
  const role = String(roleTitle || "دبیر دپارتمان").trim();
  const expiry = expiresAt ? new Date(expiresAt) : null;
  const expiryFa = expiry && Number.isFinite(expiry.getTime())
    ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        calendar: "persian", timeZone: "Asia/Tehran", dateStyle: "long", timeStyle: "short"
      }).format(expiry)
    : "";
  const subject = "دعوت به پنل " + department + " در فصل سوم";
  const lines = [
    name + " گرامی،",
    "",
    "شما به‌عنوان «" + role + "» در «" + department + "» پایگاه خبری فصل سوم منصوب شده‌اید.",
    "برای ورود به پنل فصل سوم، روی پیوند زیر بزنید. در نخستین ورود، نام کاربری و گذرواژه اختصاصی خودتان را تعیین می‌کنید و ورودهای بعدی با همان نام کاربری (یا ایمیل) و گذرواژه انجام می‌شود.",
    "",
    inviteUrl,
    "",
    expiryFa ? "این پیوند یک‌بارمصرف است و تا " + expiryFa + " اعتبار دارد." : "این پیوند یک‌بارمصرف و زمان‌دار است.",
    "گذرواژه شما فقط توسط خودتان تعیین می‌شود و در این ایمیل هیچ گذرواژه‌ای وجود ندارد. پیوند را در اختیار دیگران نگذارید.",
    "",
    "با احترام،",
    "پایگاه خبری فصل سوم — پایگاه خبری حقوق ملت",
    "https://faslesevom.ir"
  ];
  const text = lines.join("\n");
  const html = "<div dir=\"rtl\" lang=\"fa\" style=\"font-family:Tahoma,Arial,sans-serif;line-height:2;color:#17263d;max-width:560px;margin:0 auto;padding:24px\">"
    + "<h1 style=\"font-size:20px;color:#22668d\">فصل سوم</h1>"
    + "<p>" + escapeHtml(name) + " گرامی،</p>"
    + "<p>شما به‌عنوان «" + escapeHtml(role) + "» در «" + escapeHtml(department) + "» پایگاه خبری فصل سوم منصوب شده‌اید.</p>"
    + "<p>برای ورود به پنل مدیریت دپارتمان خود، روی دکمه زیر بزنید. در نخستین ورود، نام کاربری و گذرواژه اختصاصی خودتان را تعیین می‌کنید و ورودهای بعدی با همان نام کاربری (یا ایمیل) و گذرواژه انجام می‌شود.</p>"
    + "<p style=\"text-align:center;margin:28px 0\"><a href=\"" + escapeHtml(inviteUrl) + "\" style=\"background:#22668d;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:10px;font-weight:bold\">ورود به پنل فصل سوم</a></p>"
    + "<p style=\"font-size:13px;color:#6d7d94\">اگر دکمه کار نکرد، این نشانی را در مرورگر باز کنید:<br><span dir=\"ltr\">" + escapeHtml(inviteUrl) + "</span></p>"
    + (expiryFa ? "<p>این پیوند یک‌بارمصرف است و تا " + escapeHtml(expiryFa) + " اعتبار دارد.</p>" : "<p>این پیوند یک‌بارمصرف و زمان‌دار است.</p>")
    + "<p>گذرواژه شما فقط توسط خودتان تعیین می‌شود و در این ایمیل هیچ گذرواژه‌ای وجود ندارد. پیوند را در اختیار دیگران نگذارید.</p>"
    + "<p>با احترام،<br>پایگاه خبری فصل سوم — پایگاه خبری حقوق ملت</p>"
    + "</div>";
  return { subject, text, html };
}

// ارسال عمومی از همان مسیر Resend زنده فراخوان همکاری؛ برای هشدار
// سقف هوش مصنوعی. پرچم دعوت INVITE_EMAIL_SENDING_ENABLED فقط دعوت را
// می‌بندد و هشدار عملیاتی مدیر را نمی‌بندد.
export async function sendResendEmail(env, { to, subject, text, html }, fetchImpl = fetch) {
  if (!emailConfigured(env)) return { sent: false, status: "not_configured" };
  const fromRaw = String(env.EMAIL_FROM).trim();
  const from = fromRaw.includes("<") ? fromRaw : "فصل سوم <" + fromRaw + ">";
  let response;
  try {
    response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "authorization": "Bearer " + String(env.RESEND_API_KEY).trim(),
        "content-type": "application/json"
      },
      body: JSON.stringify({ from, to, subject, text, html })
    });
  } catch {
    return { sent: false, status: "failed", error: "اتصال به سرویس ارسال ایمیل برقرار نشد." };
  }
  if (!response || !response.ok) {
    return { sent: false, status: "failed", error: "سرویس ایمیل درخواست را نپذیرفت (کد " + (response ? response.status : "نامشخص") + ")." };
  }
  return { sent: true, status: "sent" };
}

export async function sendInviteEmail(env, invite, fetchImpl = fetch) {
  if (!inviteEmailSendingEnabled(env)) return { sent: false, status: "disabled" };
  if (!emailConfigured(env)) return { sent: false, status: "not_configured" };
  const fromRaw = String(env.EMAIL_FROM).trim();
  const from = fromRaw.includes("<") ? fromRaw : "فصل سوم <" + fromRaw + ">";
  const message = buildInviteEmail(invite);
  let response;
  try {
    response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "authorization": "Bearer " + String(env.RESEND_API_KEY).trim(),
        "content-type": "application/json"
      },
      body: JSON.stringify({
        from,
        to: [invite.email],
        subject: message.subject,
        text: message.text,
        html: message.html
      })
    });
  } catch {
    return { sent: false, status: "failed", error: "اتصال به سرویس ارسال ایمیل برقرار نشد." };
  }
  if (!response || !response.ok) {
    return {
      sent: false,
      status: "failed",
      error: "سرویس ایمیل درخواست را نپذیرفت (کد " + (response ? response.status : "نامشخص") + "). دامنه فرستنده و تنظیمات Resend را بررسی کنید."
    };
  }
  return { sent: true, status: "sent" };
}
