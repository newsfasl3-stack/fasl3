// نقش‌های اصلی و مهم قابل تخصیص در پنل (دستور شهرام، ۷ دی ۱۴۰۵):
// فهرست تخصیص نقش فقط همین چند نقش اصلی است؛ «مدیر ارشد سایت» عنوان
// جداگانه نیست (همان admin با عنوان «مدیر سامانه» است) و «مدیر رسانه»
// نقش ارشد تحریریه می‌ماند. نقش‌های فرعی موجود در پایگاه داده حذف
// نمی‌شوند و انتساب فعلی هیچ‌کس بی‌صدا از دست نمی‌رود؛ فقط در فهرست
// تخصیص دیده نمی‌شوند و هنگام ذخیره نقش‌های اصلی، حفظ می‌شوند.
export const MAIN_ROLE_CODES = [
  "admin",               // مدیر سامانه
  "managing_director",   // مدیرمسئول
  "chief_editor",        // سردبیر
  "media_manager",       // مدیر رسانه
  "desk_editor",         // دبیر دپارتمان (عمومی)
  "dept_citizenship_editor",
  "dept_society_editor",
  "dept_education_editor",
  "dept_business_editor",
  "dept_multimedia_editor",
  "dept_international_editor",
  "dept_other_editor",
  "reporter",            // خبرنگار
  "volunteer_writer",    // همکار افتخاری
  "finance_manager",     // مدیر مالی
  "auditor"              // بازرس
];
export const MAIN_ROLE_SET = new Set(MAIN_ROLE_CODES);
export const isMainRole = (code) => MAIN_ROLE_SET.has(code);
// ترتیب نمایش فهرست تخصیص: همان ترتیب بالا، دبیران دپارتمان کنار هم.
export function sortMainRoles(rows) {
  const order = new Map(MAIN_ROLE_CODES.map((code, i) => [code, i]));
  return [...rows].filter(r => MAIN_ROLE_SET.has(r.code))
    .sort((a, b) => order.get(a.code) - order.get(b.code));
}
