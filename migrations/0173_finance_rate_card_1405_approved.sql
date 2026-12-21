-- مصوبه نهایی شهرام: نرخ‌نامه حق‌التحریر ۱۴۰۵ فعال می‌شود.
-- پایه‌های اصلاح‌شده: مصاحبه ۱٫۵، پادکست ۲ و ویدئو ۲٫۵ میلیون تومان.
UPDATE fin_rate_card_items SET amount_rial=15000000 WHERE item_code='INTERVIEW' AND rate_card_version_id IN (SELECT id FROM fin_rate_card_versions WHERE rate_card_id='rate-card-royalty-1405-draft');
UPDATE fin_rate_card_items SET amount_rial=20000000 WHERE item_code='PODCAST' AND rate_card_version_id IN (SELECT id FROM fin_rate_card_versions WHERE rate_card_id='rate-card-royalty-1405-draft');
UPDATE fin_rate_card_items SET amount_rial=25000000 WHERE item_code='VIDEO' AND rate_card_version_id IN (SELECT id FROM fin_rate_card_versions WHERE rate_card_id='rate-card-royalty-1405-draft');
UPDATE fin_rate_card_items SET is_enabled=1 WHERE rate_card_version_id IN (SELECT id FROM fin_rate_card_versions WHERE rate_card_id='rate-card-royalty-1405-draft' AND version_no=1);
UPDATE fin_rate_card_versions SET status='approved',approved_by='49041eae-6a2f-4a83-96e4-97320c1a9e4a',approved_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),approved_document_ref='مصوبه شهرام مختاری ـ اصلاحیه و مصوبه نهایی نرخ‌نامه حق‌التحریر ۱۴۰۵ ـ ۱ دی ۱۴۰۵',notes='نسخه مصوب ۱۴۰۵؛ تسویه ماهانه؛ نرخ پایه پیش‌فرض، افزایش فقط با دلیل و تأیید مقام مجاز، سقف قطعی غیرقابل عبور؛ هزینه جانبی جدا با تأیید قبلی و مستندات.' WHERE rate_card_id='rate-card-royalty-1405-draft' AND version_no=1 AND status='draft';
UPDATE fin_rate_cards SET code='ROYALTY-1405',status='approved',approved_by='49041eae-6a2f-4a83-96e4-97320c1a9e4a',approved_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id='rate-card-royalty-1405-draft';
INSERT OR IGNORE INTO fin_audit_logs(id,actor_user_id,action,entity_type,entity_id,after_json,created_at)
VALUES('audit-rate-card-1405-approved','49041eae-6a2f-4a83-96e4-97320c1a9e4a','rate_version_approved','rate_card','rate-card-royalty-1405-draft','{"code":"ROYALTY-1405","year":1405,"items":11,"document":"مصوبه نهایی شهرام"}',strftime('%Y-%m-%dT%H:%M:%fZ','now'));
