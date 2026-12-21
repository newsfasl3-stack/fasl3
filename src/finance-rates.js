// پیوست شماره ۱ ـ جدول نرخ حق‌التحریر پایگاه خبری فصل سوم (سال ۱۴۰۵)
// وضعیت: نسخه مصوب سال ۱۴۰۵ با مصوبه شهرام.
export const RATE_CARD_1405_DRAFT = Object.freeze({
  title: "پیوست شماره ۱ - جدول نرخ حق‌التحریر پایگاه خبری فصل سوم",
  effective_year: 1405,
  currency: "TOMAN",
  settlement_cycle: "monthly",
  status: "approved",
  is_enabled: true,
  eligibility_rules: {
    requires_order_or_approved_pitch: true,
    requires_editorial_approval: true,
    requires_publication: true
  },
  default_multipliers: {
    specialty: { min: 1.0, max: 1.2, levels: { routine: 1.0, specialized: 1.1, deep_legal_analysis: 1.2 } },
    urgency: { min: 1.0, max: 1.2, levels: { normal: 1.0, urgent: 1.2 } }
  },
  calculation_formula: "min(base_rate * specialty_multiplier * urgency_multiplier, max_cap)",
  items: [
    { code: "SHORT_NEWS", row: 1, title: "خبر کوتاه", unit: "هر مطلب", base_rate: 300000, max_cap: 500000, specialty_min: 1.0, specialty_max: 1.2, urgency_min: 1.0, urgency_max: 1.2 },
    { code: "DETAILED_NEWS", row: 2, title: "خبر تفصیلی", unit: "هر مطلب", base_rate: 550000, max_cap: 900000, specialty_min: 1.0, specialty_max: 1.2, urgency_min: 1.0, urgency_max: 1.2 },
    { code: "NEWS_REPORT", row: 3, title: "گزارش خبری", unit: "هر گزارش", base_rate: 800000, max_cap: 1200000, specialty_min: 1.0, specialty_max: 1.2, urgency_min: 1.0, urgency_max: 1.2 },
    { code: "FIELD_REPORT", row: 4, title: "گزارش میدانی", unit: "هر گزارش", base_rate: 1200000, max_cap: 2000000, specialty_min: 1.0, specialty_max: 1.2, urgency_min: 1.0, urgency_max: 1.2 },
    { code: "ANALYTICAL_REPORT", row: 5, title: "گزارش تحلیلی", unit: "هر گزارش", base_rate: 1500000, max_cap: 2600000, specialty_min: 1.0, specialty_max: 1.2, urgency_min: 1.0, urgency_max: 1.2 },
    { code: "INTERVIEW", row: 6, title: "مصاحبه", unit: "هر مصاحبه", base_rate: 1500000, max_cap: 2300000, specialty_min: 1.0, specialty_max: 1.2, urgency_min: 1.0, urgency_max: 1.2, notes: "شامل پیاده‌سازی متنی و ویرایش تخصصی" },
    { code: "EXCLUSIVE_OPINION", row: 7, title: "یادداشت اختصاصی", unit: "هر اثر", base_rate: 1100000, max_cap: 1800000, specialty_min: 1.0, specialty_max: 1.2, urgency_min: 1.0, urgency_max: 1.2 },
    { code: "PHOTO_REPORT", row: 8, title: "گزارش تصویری", unit: "هر خروجی", base_rate: 750000, max_cap: 1250000, specialty_min: 1.0, specialty_max: 1.2, urgency_min: 1.0, urgency_max: 1.2 },
    { code: "PODCAST", row: 9, title: "پادکست", unit: "هر خروجی", base_rate: 2000000, max_cap: 3200000, specialty_min: 1.0, specialty_max: 1.2, urgency_min: 1.0, urgency_max: 1.2, notes: "برای خروجی‌های کوتاه تا متوسط (حدود ۵ تا ۱۰ دقیقه)" },
    { code: "VIDEO", row: 10, title: "ویدئو", unit: "هر خروجی", base_rate: 2500000, max_cap: 3800000, specialty_min: 1.0, specialty_max: 1.2, urgency_min: 1.0, urgency_max: 1.2, notes: "برای خروجی‌های کوتاه تا متوسط (حدود ۵ تا ۱۰ دقیقه)" },
    { code: "EDUCATIONAL_LEGAL", row: 11, title: "محتوای آموزشی حقوقی", unit: "هر اثر", base_rate: 1300000, max_cap: 2200000, specialty_min: 1.0, specialty_max: 1.2, urgency_min: 1.0, urgency_max: 1.2 }
  ]
});

const ORDER_TYPES = new Set(["official_order", "approved_pitch", "سفارش رسمی", "پیشنهاد تأییدشده خبرنگار"]);
const PAYMENT_STATUSES = new Set(["pending_approval", "approved", "paid", "rejected", "در انتظار تأیید", "تأییدشده", "پرداخت‌شده", "ردشده"]);
const text = (v) => typeof v === "string" ? v.trim() : "";
const num = (v) => typeof v === "number" && Number.isFinite(v) ? v : NaN;

// ماده ۱۵: فیلدهای الزامی؛ مواد ۳ و ۹: بدون تأیید تحریریه یا انتشار مبلغ صفر؛
// ماده ۶ و پیوست ۱: فرمول و سقف؛ ماده ۱۴: مأموریت ویژه با مجوز مالی جایگزین سقف؛
// مواد ۴ و ۲۴: بازآفرینی قالب دیگر رکورد مالی جدید نمی‌سازد مگر تولید مستقل با تأیید سردبیر.
export function calculateContentFee(record = {}) {
  const errors = [];
  for (const field of ["contributor_name", "title", "content_code", "publish_date", "editor_name", "order_type"]) {
    if (!text(record[field])) errors.push(`فیلد الزامی ${field} لازم است.`);
  }
  const item = RATE_CARD_1405_DRAFT.items.find((x) => x.code === record.content_code);
  if (text(record.content_code) && !item) errors.push("content_code باید یکی از ۱۱ کد نرخ‌نامه باشد.");
  if (text(record.order_type) && !ORDER_TYPES.has(record.order_type)) errors.push("order_type باید سفارش رسمی یا پیشنهاد تأییدشده خبرنگار باشد.");
  if (text(record.publish_date) && Number.isNaN(Date.parse(record.publish_date))) errors.push("publish_date معتبر نیست.");
  if (typeof record.editorial_approved !== "boolean") errors.push("editorial_approved باید true یا false باشد.");
  if (typeof record.published !== "boolean") errors.push("published باید true یا false باشد.");
  const specialty = num(record.specialty_multiplier), urgency = num(record.urgency_multiplier);
  if (!(specialty >= 1.0 && specialty <= 1.2)) errors.push("specialty_multiplier باید بین ۱٫۰ تا ۱٫۲ باشد.");
  if (!(urgency >= 1.0 && urgency <= 1.2)) errors.push("urgency_multiplier باید بین ۱٫۰ تا ۱٫۲ باشد.");
  const extra = record.extra_expenses ?? 0;
  if (!Number.isSafeInteger(extra) || extra < 0) errors.push("extra_expenses باید عدد صحیح غیرمنفی تومان باشد و جدا از حق‌التحریر، با تأیید قبلی و مستندات ثبت شود.");
  const override = record.special_mission_override ?? null;
  if (override !== null && (!Number.isSafeInteger(override) || override <= 0)) errors.push("special_mission_override باید مبلغ مثبت تومان باشد.");
  if (override !== null && record.special_mission_authorized !== true) errors.push("مأموریت ویژه طبق ماده ۱۴ مجوز مالی می‌خواهد.");
  if (record.payment_status !== undefined && !PAYMENT_STATUSES.has(record.payment_status)) errors.push("payment_status معتبر نیست.");
  if (errors.length) return { ok: false, eligible: false, errors, final_fee_toman: 0, final_fee_rial: 0, extra_expenses_toman: 0, rate_card_status: "approved", is_enabled: true };

  const proposed = record.proposed_amount_toman ?? null, approvedAmt = record.approved_amount_toman ?? null;
  for (const [v,n] of [[proposed,"proposed_amount_toman"],[approvedAmt,"approved_amount_toman"]]) {
    if (v !== null && (!Number.isSafeInteger(v) || v <= 0)) errors.push(n+" باید مبلغ مثبت تومان باشد.");
    if (v !== null && item && (v < item.base_rate || v > item.max_cap)) errors.push(n+" باید در محدوده نرخ پایه تا سقف قطعی باشد.");
  }
  const aboveBase = [proposed, approvedAmt].some(v => v !== null && item && v > item.base_rate);
  if (aboveBase && !text(record.increase_reason)) errors.push("مبلغ بیشتر از نرخ پایه ثبت دلیل می‌خواهد.");
  if (aboveBase && !text(record.increase_approved_by)) errors.push("مبلغ بیشتر از نرخ پایه تأیید مقام مجاز می‌خواهد.");
  if (errors.length) return { ok: false, eligible: false, errors, final_fee_toman: 0, final_fee_rial: 0, extra_expenses_toman: 0, rate_card_status: "approved", is_enabled: true };
  const repurposed = record.is_repurposed === true && record.independent_production_approved !== true;
  const eligible = record.editorial_approved === true && record.published === true && !repurposed;
  let fee = 0;
  if (eligible) {
    fee = Math.min(override !== null ? override : (approvedAmt ?? Math.round(item.base_rate * specialty * urgency)), item.max_cap);
  }
  return {
    ok: true, eligible, errors: [],
    content_code: item.code, base_rate_toman: item.base_rate, max_cap_toman: item.max_cap,
    specialty_multiplier: specialty, urgency_multiplier: urgency,
    special_mission_override_toman: override, proposed_amount_toman: proposed, approved_amount_toman: approvedAmt, increase_reason: text(record.increase_reason) || null, increase_approved_by: text(record.increase_approved_by) || null,
    final_fee_toman: fee, final_fee_rial: fee * 10,
    extra_expenses_toman: extra, settlement_cycle: "monthly",
    payment_status: record.payment_status || "pending_approval",
    rate_card_status: "approved", is_enabled: true,
    reason: repurposed ? "بازآفرینی قالب دیگر طبق مواد ۴ و ۲۴ رکورد مالی جدید نمی‌سازد." :
      !eligible ? "بدون تأیید تحریریه یا انتشار، طبق مواد ۳ و ۹ مبلغ صفر است." : "محاسبه بر مبنای نرخ‌نامه مصوب ۱۴۰۵."
  };
}
