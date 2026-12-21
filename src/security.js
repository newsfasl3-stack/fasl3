// امنیت لبه سایت: ریدایرکت اجباری HTTPS، هدرهای امنیتی و مقایسه زمان‌ثابت.
// دستور شهرام (۳۰ آذر ۱۴۰۵) پس از گزارش بررسی امنیتی.

const HSTS = "max-age=31536000; includeSubDomains";
const PUBLIC_CSP = "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'";
const PERMISSIONS_POLICY = "camera=(), microphone=(), geolocation=(), payment=(), usb=()";

// طرح واقعی درخواست از دید بازدیدکننده؛ پشت Cloudflare پروتکل URL همان
// طرح لبه است و cf-visitor آن را تأیید می‌کند. اگر هرکدام https بود،
// درخواست امن است تا حلقه ریدایرکت ساخته نشود.
export function requestScheme(request) {
  const cfVisitor = request.headers.get("cf-visitor") || "";
  const match = /"scheme"\s*:\s*"(https?)"/.exec(cfVisitor);
  if (match) return match[1];
  try { return new URL(request.url).protocol.replace(":", ""); } catch { return "https"; }
}

// فقط دامنه‌های خود سایت به HTTPS اجبار می‌شوند؛ www هم مستقیم به دامنه
// اصلی امن می‌رود تا زنجیره ریدایرکت کوتاه بماند.
export function httpsRedirect(request) {
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();
  if (host !== "faslesevom.ir" && host !== "www.faslesevom.ir") return null;
  // www روی HTTPS را خود Worker مدیریت می‌کند (ربات پیش‌نمایش پیوند نباید
  // ریدایرکت خالی بگیرد)؛ اینجا فقط HTTP اجبار می‌شود.
  const scheme = url.protocol === "http:" ? "http" : requestScheme(request);
  if (scheme === "https") return null;
  url.protocol = "https:";
  url.hostname = "faslesevom.ir";
  url.port = "";
  return Response.redirect(url.toString(), 301);
}

export function withSecurityHeaders(response, request) {
  const headers = new Headers(response.headers);
  if (requestScheme(request) === "https") headers.set("strict-transport-security", HSTS);
  if (!headers.has("x-content-type-options")) headers.set("x-content-type-options", "nosniff");
  if (!headers.has("referrer-policy")) headers.set("referrer-policy", "strict-origin-when-cross-origin");
  if (!headers.has("permissions-policy")) headers.set("permissions-policy", PERMISSIONS_POLICY);
  const type = headers.get("content-type") || "";
  if (type.includes("text/html")) {
    const csp=headers.get("content-security-policy");
    if (!csp) headers.set("content-security-policy", PUBLIC_CSP);
    else if (!/frame-ancestors\s/i.test(csp) && headers.get("x-frame-options") !== "DENY") headers.set("content-security-policy", csp+"; frame-ancestors 'self'");
    if (!headers.has("x-frame-options")) headers.set("x-frame-options", "SAMEORIGIN");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// مقایسه زمان‌ثابت رشته‌ها: هر دو طرف نخست هش می‌شوند تا طول ورودی هم
// از زمان مقایسه خوانده نشود.
export async function timingSafeEqualStr(a, b) {
  const enc = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(String(a ?? ""))),
    crypto.subtle.digest("SHA-256", enc.encode(String(b ?? "")))
  ]);
  const x = new Uint8Array(da), y = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
