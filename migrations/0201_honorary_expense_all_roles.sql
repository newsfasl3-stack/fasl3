-- ثبت هزینه ایاب‌وذهاب و مأموریت برای دبیر و همه همکاران افتخاری باز است.
-- مشاهده نمای شخصی مالی و ثبت هزینه خود به همه نقش‌ها داده می‌شود؛
-- بررسی، تأیید و پرداخت همچنان فقط با مجوزهای مدیریتی مالی انجام می‌شود.
INSERT OR IGNORE INTO fin_permissions(code,title,description,is_sensitive) VALUES
 ('fin.self.view','مشاهده مطالب و مبالغ خود','مشاهده پرونده‌ها، پرداخت‌ها، فیش و اعلان‌های خود',0),
 ('fin.expense.self.request','ثبت هزینه مأموریت و ایاب‌وذهاب خود','درخواست تسویه هزینه‌های ایاب‌وذهاب، مأموریت، اقامت و خوراک با تأیید قبلی و مستندات؛ جدا از حق‌الزحمه',0);

INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_id,scope_key,created_by)
SELECT r.id,p.code,'global',NULL,'*',NULL
FROM roles r
JOIN fin_permissions p ON p.code IN ('fin.self.view','fin.expense.self.request');
