-- افزودن دپارتمان مستقل بین‌الملل به ساختار تحریریه
INSERT OR IGNORE INTO roles(id,code,title)
VALUES ('role-dept-international-editor','dept_international_editor','دبیر دپارتمان بین‌الملل');

INSERT OR IGNORE INTO org_units(
  id,code,title,unit_type,parent_id,linked_desk_id,mission,responsibilities_json,sort_order
) VALUES (
  'org-dept-international',
  'department-international',
  'دپارتمان بین‌الملل',
  'editorial',
  'org-editorial',
  'desk-world',
  'رصد و تحلیل تحولات بین‌المللی با تمرکز بر آثار حقوقی، سیاسی، اقتصادی و انسانی آن بر ایران و شهروندان.',
  '["پوشش تحولات سازمان ملل متحد و نهادهای بین‌المللی","گزارش و تحلیل روابط خارجی، دیپلماسی و توافق‌های بین‌المللی","بررسی حقوق بین‌الملل عمومی، حقوق بشر و حقوق بشردوستانه","پیگیری تحولات منطقه‌ای و جهانی و آثار آن بر حقوق و زندگی مردم","راستی‌آزمایی خبرهای خارجی با اتکا به منابع معتبر و چندگانه"]',
  95
);
