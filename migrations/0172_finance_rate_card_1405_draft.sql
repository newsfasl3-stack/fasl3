-- پیوست شماره ۱ جدول نرخ حق‌التحریر ۱۴۰۵: پیش‌نویس غیرفعال تا مصوبه واقعی.
-- برگشت: حذف ردیف‌های ROYALTY-1405-DRAFT و ستون‌های افزوده‌شده.
ALTER TABLE fin_rate_card_items ADD COLUMN item_code TEXT;
ALTER TABLE fin_rate_card_items ADD COLUMN title_fa TEXT;
ALTER TABLE fin_rate_card_items ADD COLUMN max_cap_rial INTEGER CHECK (max_cap_rial IS NULL OR max_cap_rial >= 0);
ALTER TABLE fin_rate_card_items ADD COLUMN specialty_min_ppm INTEGER NOT NULL DEFAULT 1000000;
ALTER TABLE fin_rate_card_items ADD COLUMN specialty_max_ppm INTEGER NOT NULL DEFAULT 1200000;
ALTER TABLE fin_rate_card_items ADD COLUMN urgency_min_ppm INTEGER NOT NULL DEFAULT 1000000;
ALTER TABLE fin_rate_card_items ADD COLUMN urgency_max_ppm INTEGER NOT NULL DEFAULT 1200000;
ALTER TABLE fin_rate_card_items ADD COLUMN notes TEXT NOT NULL DEFAULT '';

INSERT OR IGNORE INTO fin_rate_cards(id,code,title,scope_type,scope_desk_id,status,created_by)
VALUES('rate-card-royalty-1405-draft','ROYALTY-1405-DRAFT','پیوست شماره ۱ - جدول نرخ حق‌التحریر پایگاه خبری فصل سوم','global',NULL,'draft',NULL);

INSERT INTO fin_rate_card_versions(rate_card_id,version_no,effective_from,effective_to,status,notes,created_by)
SELECT 'rate-card-royalty-1405-draft',1,'2026-03-21',NULL,'draft','پیش‌نویس غیرفعال سال ۱۴۰۵؛ تسویه ماهانه؛ فعال‌سازی فقط با مصوبه واقعی. فرمول: min(base_rate * specialty_multiplier * urgency_multiplier, max_cap)',NULL
WHERE NOT EXISTS (SELECT 1 FROM fin_rate_card_versions WHERE rate_card_id='rate-card-royalty-1405-draft' AND version_no=1);

INSERT OR IGNORE INTO fin_rate_card_items(id,rate_card_version_id,content_type,billing_unit,selection_basis,amount_rial,multiplier_ppm,min_units,max_units,multiplier_basis,is_enabled,item_code,title_fa,max_cap_rial,specialty_min_ppm,specialty_max_ppm,urgency_min_ppm,urgency_max_ppm,notes)
SELECT 'rate-1405-'||lower(x.code), v.id, x.code, x.unit, 'order_or_approved_pitch', x.base_toman*10, 1000000, 1, NULL, 'specialty_x_urgency', 0, x.code, x.title, x.cap_toman*10, 1000000, 1200000, 1000000, 1200000, x.notes
FROM fin_rate_card_versions v
JOIN (SELECT 'SHORT_NEWS' code,'خبر کوتاه' title,'هر مطلب' unit,300000 base_toman,500000 cap_toman,'' notes
UNION ALL SELECT 'DETAILED_NEWS','خبر تفصیلی','هر مطلب',550000,900000,''
UNION ALL SELECT 'NEWS_REPORT','گزارش خبری','هر گزارش',800000,1200000,''
UNION ALL SELECT 'FIELD_REPORT','گزارش میدانی','هر گزارش',1200000,2000000,''
UNION ALL SELECT 'ANALYTICAL_REPORT','گزارش تحلیلی','هر گزارش',1500000,2600000,''
UNION ALL SELECT 'INTERVIEW','مصاحبه','هر مصاحبه',1350000,2300000,'شامل پیاده‌سازی متنی و ویرایش تخصصی'
UNION ALL SELECT 'EXCLUSIVE_OPINION','یادداشت اختصاصی','هر اثر',1100000,1800000,''
UNION ALL SELECT 'PHOTO_REPORT','گزارش تصویری','هر خروجی',750000,1250000,''
UNION ALL SELECT 'PODCAST','پادکست','هر خروجی',1800000,3200000,'برای خروجی‌های کوتاه تا متوسط (حدود ۵ تا ۱۰ دقیقه)'
UNION ALL SELECT 'VIDEO','ویدئو','هر خروجی',2200000,3800000,'برای خروجی‌های کوتاه تا متوسط (حدود ۵ تا ۱۰ دقیقه)'
UNION ALL SELECT 'EDUCATIONAL_LEGAL','محتوای آموزشی حقوقی','هر اثر',1300000,2200000,'') x
WHERE v.rate_card_id='rate-card-royalty-1405-draft' AND v.version_no=1 AND v.status='draft';
