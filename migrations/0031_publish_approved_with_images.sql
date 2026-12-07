-- انتشار مطالب تأییدشده‌ای که تصویر دارای مجوز گرفتند (مایگریشن ۰۰۳۱).
-- تاریخ: 2026-12-07 18:07 UTC. فقط مطالب فهرست‌شده زیر که وضعیتشان approved است به published تبدیل می‌شوند.
-- هر مطلب: ۲ منبع با میزبان متفاوت، متن ۳۲۳ تا ۴۳۹ واژه، بدون بلوک راستی‌آزمایی، بدون ممنوعیت، تصویر دارای مجوز (پین بررسی‌شده ویکی‌مدیا کامانز) دارد.
-- مطالب بلوک سخت (rights-01/06/09 ،world-03/07/09) و rights-04 و world-10 (در وضعیت editing) در این مهاجرت نیستند و منتشر نمی‌شوند.
-- idempotent: اسنپ‌شات INSERT OR IGNORE؛ UPDATE فقط روی status='approved' اثر می‌گذارد؛ audit INSERT OR IGNORE.
-- بازگشت: فایل rollback در ~/workspace/fasl3-publish-58-rollback-0031.sql (خارج از migrations/).
PRAGMA foreign_keys = ON;

-- گام ۱: اسنپ‌شات وضعیت پیشین هر مطلب در article_versions.
INSERT OR IGNORE INTO article_versions (id, article_id, version_number, snapshot_json, changed_by, change_note)
SELECT 'publish-0031-' || a.id, a.id,
 (SELECT COALESCE(MAX(v.version_number),0)+1 FROM article_versions v WHERE v.article_id=a.id),
 json_object('title',a.title,'slug',a.slug,'lead',a.lead,'body',a.body,'status',a.status,'desk_id',a.desk_id,'seo_title',a.seo_title,'meta_description',a.meta_description,'published_at',a.published_at,'image_url',a.image_url,'image_alt',a.image_alt,'image_credit',a.image_credit,'image_license',a.image_license,'image_source_url',a.image_source_url),
 NULL,'انتشار ۰۰۳۱ — snapshot پیش از تغییر وضعیت به published'
FROM articles a WHERE a.id IN ('restored-economy-08','restored-education-06','restored-education-07','restored-multimedia-09','restored-rights-10','restored-society-03');

-- گام ۲: تغییر وضعیت به published + ثبت published_at (فقط روی approved اثر می‌گذارد).
UPDATE articles SET status='published', published_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'), updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id IN ('restored-economy-08','restored-education-06','restored-education-07','restored-multimedia-09','restored-rights-10','restored-society-03') AND status='approved';

-- گام ۳: ردیف audit_logs برای هر انتشار.
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES ('publish-0031-restored-economy-08', NULL, 'article_published', 'article', 'restored-economy-08', '{"migration":"0031","title":"حقوق سهام‌دار اقلیت در شرکت سهامی؛ حق رأی و اطلاعات با رعایت تشریفات قانونی قابل پیگیری است","image_licensed":true}');
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES ('publish-0031-restored-education-06', NULL, 'article_published', 'article', 'restored-education-06', '{"migration":"0031","title":"اعتراض به رأی؛ مهلت و مرجع صالح را از نوع رأی و ابلاغیه تشخیص دهید","image_licensed":true}');
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES ('publish-0031-restored-education-07', NULL, 'article_published', 'article', 'restored-education-07', '{"migration":"0031","title":"شکایت از تصمیم اداری؛ ابتدا صلاحیت دیوان عدالت اداری و مرجع اعتراض را بررسی کنید","image_licensed":true}');
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES ('publish-0031-restored-multimedia-09', NULL, 'article_published', 'article', 'restored-multimedia-09', '{"migration":"0031","title":"متن ویدئوی آموزشی: تفاوت رأی بدوی، تجدیدنظر و فرجام‌خواهی","image_licensed":true}');
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES ('publish-0031-restored-rights-10', NULL, 'article_published', 'article', 'restored-rights-10', '{"migration":"0031","title":"اصل ۲۹ قانون اساسی؛ تأمین اجتماعی حق همگانی و تعهد دولت در چارچوب قانون است","image_licensed":true}');
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES ('publish-0031-restored-society-03', NULL, 'article_published', 'article', 'restored-society-03', '{"migration":"0031","title":"حق آموزش کودکان؛ ثبت‌نام مدرسه به‌تنهایی دسترسی برابر را تضمین نمی‌کند","image_licensed":true}');
