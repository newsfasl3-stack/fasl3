import { articleMinimumWords, countPublicationWords, isInformationalArticle, isMultimediaArticle } from "./editorial-policy.js";

// صف «منتظر تأیید انتشار» فقط مطلب آماده انتشار را نشان می‌دهد:
// پرونده خبر ساخته‌شده، متن کاملِ حداقل یا معاف، نگاه حقوقی کامل،
// عکس پذیرفته‌شده یا معافیت اطلاع‌رسانی/چندرسانه‌ای و بدون نقص تحلیل.
// مورد ناقص در پروسه سوژه/تولید با علت دقیق می‌ماند، نه در این صف.
export function publishReadyAssessment(article, options = {}) {
  const reasons = [];
  if (!article || !article.id) reasons.push("پرونده خبر هنوز ساخته نشده است");
  else {
    if (["published", "corrected", "archived"].includes(article.status)) reasons.push("مطلب منتشر یا بایگانی شده است");
    if (article.manual_draft) reasons.push("پیش‌نویس دستی است");
    const words = article.word_count !== undefined && article.word_count !== null
      ? Number(article.word_count) || 0
      : countPublicationWords(article.body || "");
    const minimum = articleMinimumWords(article);
    if (words < minimum) reasons.push(`متن ${words} واژه از حداقل ${minimum} واژه است`);
    const exempt = isMultimediaArticle(article) || isInformationalArticle(article) || article.desk_id === "desk-multimedia";
    if (!exempt && !String(article.image_url || "").trim()) reasons.push("عکس پذیرفته‌شده ندارد");
    if (!exempt && options.legalBlock) reasons.push(options.legalBlock);
    if (options.queueReason && String(options.queueReason).includes("نیازمند ویرایش تحلیل")) reasons.push("نیازمند ویرایش تحلیل است");
  }
  return { ready: reasons.length === 0, reasons };
}
