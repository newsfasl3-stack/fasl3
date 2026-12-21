-- دستور شهرام (۱ دی ۱۴۰۵): دسترسی کامل مدیریت مالی برای مدیر ارشد (admin)، مدیر رسانه، مدیر مالی و مدیرمسئول.
-- علت بسته‌بودن پنل: راه‌اندازی مجوزها هرگز اجرا نشده بود (فهرست و واگذاری‌ها خالی) و مسیر راه‌اندازی واگذاری به نقش خود مدیر را هم ممنوع می‌کرد.
INSERT OR IGNORE INTO fin_permissions(code,title,description,is_sensitive) VALUES
  ('fin.view.summary','مشاهده خلاصه مالی','مشاهده داشبورد و گزارش‌های مجاز',0),
  ('fin.revenue.create','ثبت درآمد','ثبت منابع درآمدی و اسناد دریافت',0),
  ('fin.expense.create','ثبت هزینه','ثبت درخواست هزینه و اسناد',0),
  ('fin.payment.request','درخواست پرداخت','ایجاد درخواست پرداخت بدون امکان تأیید خودکار',1),
  ('fin.doc.review','بررسی سند مالی','بررسی و اعلام نظر درباره اسناد',0),
  ('fin.commitment.approve','تأیید تعهد','تأیید تعهد در سقف و دامنه مجاز',1),
  ('fin.payment.approve','تأیید پرداخت','تأیید درخواست پرداخت با رعایت تفکیک وظایف',1),
  ('fin.payment.record_tx','ثبت تراکنش پرداخت','ثبت نتیجه واقعی تراکنش بانکی',1),
  ('fin.doc.revise','اصلاح سند','ثبت سند اصلاحی بدون بازنویسی سند قطعی',1),
  ('fin.rates.manage','مدیریت نرخ‌نامه','ایجاد و تصویب نسخه نرخ‌نامه',1),
  ('fin.budget.manage','مدیریت بودجه','ثبت و تصویب بودجه و کنترل اعتبار',1),
  ('fin.contracts.manage','مدیریت قرارداد','مدیریت قرارداد و تعهدات قراردادی',1),
  ('fin.reports.confidential','گزارش محرمانه','دسترسی به گزارش‌های محرمانه مالی',1),
  ('fin.permissions.manage','مدیریت مجوزهای مالی','اعطای مجوز و تفویض اختیار مالی',1),
  ('fin.payment.override_sod','استثنای تفکیک وظایف','استثنای محدود و مستدل از کنترل تفکیک وظایف',1),
  ('fin.royalty.create','ایجاد پرونده حق‌التحریر','ایجاد مورد قابل بررسی برای اثر منتشرشده',0),
  ('fin.dispute.manage','رسیدگی به اعتراض','ارجاع، تمدید و تعیین تکلیف اعتراض مالی',1),
  ('fin.commitment.request','درخواست تعهد','ثبت درخواست تعهد در چارچوب بودجه مصوب',0),
  ('fin.petty_cash.manage','مدیریت تنخواه','تخصیص، بررسی و تسویه تنخواه‌گردان',1),
  ('fin.calendar.manage','مدیریت تقویم مالی','ثبت تعطیلات و روزهای کاری برای محاسبه مهلت اعتراض',1);

INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_id,scope_key,max_amount_rial,starts_at,created_by)
SELECT r.id,p.code,'global',NULL,'*',NULL,strftime('%Y-%m-%dT%H:%M:%fZ','now'),
  (SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles ar ON ar.id=ur.role_id WHERE ar.code='admin' AND u.status='active' ORDER BY u.created_at LIMIT 1)
FROM roles r CROSS JOIN fin_permissions p
WHERE r.code IN ('admin','media_manager','finance_manager','managing_director');

INSERT OR IGNORE INTO fin_audit_logs(id,actor_user_id,action,entity_type,entity_id,after_json,created_at)
VALUES('audit-finance-full-access-managers-1405',
  (SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles ar ON ar.id=ur.role_id WHERE ar.code='admin' AND u.status='active' ORDER BY u.created_at LIMIT 1),
  'permission_catalog_bootstrapped','finance','permission-catalog',
  '{"permissions":20,"full_access_roles":["admin","media_manager","finance_manager","managing_director"],"document":"دستور شهرام مختاری ـ دسترسی کامل مدیریت مالی مدیران ـ ۱ دی ۱۴۰۵"}',
  strftime('%Y-%m-%dT%H:%M:%fZ','now'));
