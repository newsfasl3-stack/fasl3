// سقف روزانه کارهای Manus برای هر کاربر مجاز: تولید کلیپ و فایل صوتی
// دستی است، اما کلیک مکرر نباید اعتبار Manus را بی‌حساب مصرف کند.
// شمارش روی video_jobs است و هر دو قالب صوت و ویدیو را با هم می‌شمارد؛
// خطای خواندن شمارش، ساخت کار تازه را متوقف می‌کند نه آزاد.
export const MANUS_JOBS_PER_USER_PER_DAY = 10;

export async function manusDailyBudgetAvailable(env, userId) {
  if (!env?.DB?.prepare || !userId) return false;
  try {
    const row = await env.DB.prepare(
      "SELECT COUNT(*) n FROM video_jobs WHERE created_by=? AND created_at>=datetime('now','-1 day')"
    ).bind(userId).first();
    return Number(row?.n || 0) < MANUS_JOBS_PER_USER_PER_DAY;
  } catch {
    return false;
  }
}
