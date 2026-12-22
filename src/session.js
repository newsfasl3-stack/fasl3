// نشست مشترک پنل: توکن ورود علاوه بر سربرگ Bearer در کوکی امن مرورگر هم
// نگه داشته می‌شود تا پنل تحریریه، تیکتینگ، پیشخوان اعضا و مدیریت مالی
// در هر زبانه همان نشست را بشناسند و ورود دوباره لازم نباشد.
export const SESSION_COOKIE = "fasl3_session";
export const SESSION_MAX_AGE = 28800; // هم‌عمر با توکن ورود (۸ ساعت)

export function sessionCookieHeader(token) {
  return SESSION_COOKIE + "=" + token + "; Path=/; Max-Age=" + SESSION_MAX_AGE +
    "; HttpOnly; Secure; SameSite=Lax";
}
export function clearSessionCookieHeader() {
  return SESSION_COOKIE + "=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax";
}
export function cookieToken(req) {
  const raw = req.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === SESSION_COOKIE) {
      const value = part.slice(i + 1).trim();
      return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value) ? value : "";
    }
  }
  return "";
}
// توکن درخواست: Bearer مقدم است؛ نبودنش کوکی نشست خوانده می‌شود. برای
// درخواست تغییردهنده با کوکی، مبدأ باید خود سایت باشد تا درخواست جعلی
// از سایت دیگر با نشست کاربر اجرا نشود.
export function sessionTokenOf(req) {
  const auth = req.headers.get("Authorization") || "";
  if (auth.startsWith("Bearer ") && auth.slice(7).trim()) return auth.slice(7).trim();
  const token = cookieToken(req);
  if (!token) return "";
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.headers.get("Origin") || "";
    let same = false;
    try { same = new URL(origin).origin === new URL(req.url).origin; } catch {}
    if (!same) return "";
  }
  return token;
}
