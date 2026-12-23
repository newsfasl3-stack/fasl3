// پخش ویدیو از پیوند اشتراک (Google Drive، YouTube، Vimeo) بدون
// بارگذاری فایل روی سایت. فقط شناسه فایل/ویدیو از پیوند شناخته‌شده
// گرفته و نشانی پخش رسمی همان سرویس ساخته می‌شود؛ هر نشانی دلخواه
// یا اسکریپتی رد می‌شود و چیزی از ورودی کاربر عیناً در قاب نمی‌نشیند.

const DRIVE_ID = /^[A-Za-z0-9_-]{10,128}$/;
const YOUTUBE_ID = /^[A-Za-z0-9_-]{6,20}$/;
const VIMEO_ID = /^\d{5,15}$/;

export function parseVideoEmbedUrl(raw) {
  let url;
  try { url = new URL(String(raw || "").trim()); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (host === "drive.google.com" || host === "docs.google.com") {
    const match = url.pathname.match(/\/file\/d\/([A-Za-z0-9_-]+)/);
    const id = (match && match[1]) || url.searchParams.get("id") || "";
    if (!DRIVE_ID.test(id)) return null;
    return { provider: "drive", id, embedUrl: "https://drive.google.com/file/d/" + id + "/preview", mime: "embed/drive" };
  }
  if (host === "youtu.be" || host === "youtube.com" || host === "www.youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com" || host === "www.youtube-nocookie.com") {
    let id = "";
    const pathMatch = url.pathname.match(/^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]+)/);
    if (pathMatch) id = pathMatch[1];
    else if (host === "youtu.be") id = url.pathname.replace(/^\//, "").split("/")[0];
    else id = url.searchParams.get("v") || "";
    if (!YOUTUBE_ID.test(id)) return null;
    return { provider: "youtube", id, embedUrl: "https://www.youtube-nocookie.com/embed/" + id, mime: "embed/youtube" };
  }
  if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
    const match = url.pathname.match(/\/(?:video\/)?(\d{5,15})(?:\/|$)/);
    const id = match ? match[1] : "";
    if (!VIMEO_ID.test(id)) return null;
    return { provider: "vimeo", id, embedUrl: "https://player.vimeo.com/video/" + id, mime: "embed/vimeo" };
  }
  return null;
}

// نشانی ذخیره‌شده فقط وقتی در قاب می‌نشیند که دقیقاً نشانی پخش رسمی
// ساخته‌شده از شناسه معتبر باشد؛ داده دست‌کاری‌شده پخش نمی‌شود.
export function storedVideoEmbed(videoUrl, videoMime) {
  if (!String(videoMime || "").startsWith("embed/")) return null;
  const parsed = parseVideoEmbedUrl(videoUrl);
  if (!parsed || parsed.embedUrl !== String(videoUrl || "")) return null;
  if (parsed.mime !== videoMime) return null;
  return parsed;
}
