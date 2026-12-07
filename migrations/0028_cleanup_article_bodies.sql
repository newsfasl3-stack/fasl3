-- پاک‌سازی بدنه خبرهای منتشرشده فصل سوم — مرحله ۲ از ۲ (بدنه، پس از 0027).
-- ۴۱ بلوک «منبع و مستندات:»: جمله‌های مستند عیناً می‌مانند؛ بخش «یادداشت تحریریه:» (دستور کار داخلی) و URLهای خام حذف می‌شوند.
-- ۳ پاراگراف پایانی «منبع: … وضعیت راستی‌آزمایی: …» در rights-03/05/07 کامل حذف می‌شود (منبع آن‌ها در 0027 ساخت‌یافته شد).
-- پاراگراف کلی «آنچه باید در ارزیابی حقوقی دید» و وضعیت‌ها دست نخورده‌اند؛ هیچ ردیفی حذف نمی‌شود.
-- ترتیب هر مرحله: snapshot در article_versions ← audit_logs ← UPDATE؛ دامنه WHERE در هر سه گام یکسان است.
-- idempotent: گارد NOT EXISTS روی change_note برای snapshot، INSERT OR IGNORE برای audit،
-- و گارد instr() روی UPDATE (پس از اجرا، نشانگر یادداشت داخلی دیگر در بدنه نیست و UPDATE دوباره صفر ردیف می‌زند).
-- بازگشت: فایل rollback در ~/workspace/fasl3-cleanup-rollback-0027-0028.sql (بدنه را از snapshot همین مهاجرت برمی‌گرداند).
PRAGMA foreign_keys = ON;

-- گام ۱: snapshot پیش از اصلاح (۴۴ خبر).
INSERT INTO article_versions (id, article_id, version_number, snapshot_json, changed_by, change_note)
SELECT
  'cleanup-0028-' || a.id,
  a.id,
  (SELECT COALESCE(MAX(v.version_number), 0) + 1 FROM article_versions v WHERE v.article_id = a.id),
  json_object(
    'title', a.title,
    'slug', a.slug,
    'lead', a.lead,
    'body', a.body,
    'status', a.status,
    'desk_id', a.desk_id,
    'seo_title', a.seo_title,
    'meta_description', a.meta_description,
    'published_at', a.published_at,
    'image_url', a.image_url,
    'image_alt', a.image_alt,
    'image_credit', a.image_credit,
    'image_license', a.image_license,
    'image_source_url', a.image_source_url
  ),
  NULL,
  'پاک‌سازی 0028 — snapshot پیش از اصلاح بدنه'
FROM articles a
WHERE a.id IN ('restored-economy-01', 'restored-economy-02', 'restored-economy-03', 'restored-economy-04', 'restored-economy-05', 'restored-economy-06', 'restored-economy-07', 'restored-economy-09', 'restored-economy-10', 'restored-education-01', 'restored-education-02', 'restored-education-03', 'restored-education-04', 'restored-education-05', 'restored-education-08', 'restored-education-09', 'restored-education-10', 'restored-multimedia-01', 'restored-multimedia-02', 'restored-multimedia-03', 'restored-multimedia-04', 'restored-multimedia-05', 'restored-multimedia-06', 'restored-multimedia-07', 'restored-multimedia-08', 'restored-multimedia-10', 'restored-rights-03', 'restored-rights-05', 'restored-rights-07', 'restored-society-01', 'restored-society-02', 'restored-society-04', 'restored-society-05', 'restored-society-06', 'restored-society-07', 'restored-society-08', 'restored-society-09', 'restored-society-10', 'restored-world-01', 'restored-world-02', 'restored-world-04', 'restored-world-05', 'restored-world-06', 'restored-world-08')
  AND NOT EXISTS (
    SELECT 1 FROM article_versions v
    WHERE v.article_id = a.id
      AND v.change_note = 'پاک‌سازی 0028 — snapshot پیش از اصلاح بدنه'
  );

-- گام ۲: ثبت در audit_logs (۴۴ ردیف).
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'cleanup-0028-audit-' || a.id,
  NULL,
  'article_cleanup_0028',
  'article',
  a.id,
  json_object('migration', '0028', 'scope', 'حذف یادداشت داخلی و URL خام از پایان بدنه')
FROM articles a
WHERE a.id IN ('restored-economy-01', 'restored-economy-02', 'restored-economy-03', 'restored-economy-04', 'restored-economy-05', 'restored-economy-06', 'restored-economy-07', 'restored-economy-09', 'restored-economy-10', 'restored-education-01', 'restored-education-02', 'restored-education-03', 'restored-education-04', 'restored-education-05', 'restored-education-08', 'restored-education-09', 'restored-education-10', 'restored-multimedia-01', 'restored-multimedia-02', 'restored-multimedia-03', 'restored-multimedia-04', 'restored-multimedia-05', 'restored-multimedia-06', 'restored-multimedia-07', 'restored-multimedia-08', 'restored-multimedia-10', 'restored-rights-03', 'restored-rights-05', 'restored-rights-07', 'restored-society-01', 'restored-society-02', 'restored-society-04', 'restored-society-05', 'restored-society-06', 'restored-society-07', 'restored-society-08', 'restored-society-09', 'restored-society-10', 'restored-world-01', 'restored-world-02', 'restored-world-04', 'restored-world-05', 'restored-world-06', 'restored-world-08');

-- گام ۳: اصلاح بدنه (۴۴ خبر؛ هر UPDATE فقط وقتی می‌زند که نشانگر یادداشت داخلی هنوز در بدنه باشد).
UPDATE articles SET body = REPLACE(body, '
<p><strong>منبع:</strong> سازمان تأمین اجتماعی، بازنشر در تأمین ۲۴، ۲ آذر ۱۴۰۵: <a href="https://newsroom.tamin24.ir/news/hkok-ml-mrkhs-zmn-br-mdrn-shghl-brkrr-shd/" rel="nofollow noopener">https://newsroom.tamin24.ir/news/hkok-ml-mrkhs-zmn-br-mdrn-shghl-brkrr-shd/</a> <strong>وضعیت راستی‌آزمایی:</strong> نسخه کامل دستور اداری و شرایط اجرایی آن باید از سازمان دریافت شود.</p>', ''), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-rights-03' AND instr(body, '<strong>وضعیت راستی‌آزمایی:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '
<p><strong>منبع:</strong> خبرگزاری مهر به نقل از سازمان حفاظت محیط زیست، ۳ آذر ۱۴۰۵: <a href="https://mehrnews.com/x3dHwV" rel="nofollow noopener">https://mehrnews.com/x3dHwV</a> <strong>وضعیت راستی‌آزمایی:</strong> متن کامل پیش‌نویس و وضعیت رسمی اعلام وصول در مجلس هنوز باید دریافت شود.</p>', ''), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-rights-05' AND instr(body, '<strong>وضعیت راستی‌آزمایی:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '
<p><strong>منبع:</strong> خبرگزاری مهر، ۱۵ آذر ۱۴۰۵: <a href="https://mehrnews.com/x3dNDS" rel="nofollow noopener">https://mehrnews.com/x3dNDS</a> <strong>وضعیت راستی‌آزمایی:</strong> تحقق انتقال پنج میلیون مترمکعب و میزان واقعی آب ورودی به تالاب باید با داده‌های روزهای بعد و گزارش شرکت آب منطقه‌ای تطبیق شود.</p>', ''), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-rights-07' AND instr(body, '<strong>وضعیت راستی‌آزمایی:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> مواد ۲، ۳، ۷ و ۱۴۸ قانون کار؛ متن قانون در پایگاه ملی قوانین و مقررات کشور. <strong>یادداشت تحریریه:</strong> گزارش توضیحی؛ برای انتشار خبری روز باید آمار و مصداق مستند افزوده شود.</p>', '<p><strong>منبع و مستندات:</strong> مواد ۲، ۳، ۷ و ۱۴۸ قانون کار؛ متن قانون در پایگاه ملی قوانین و مقررات کشور.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-society-01' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون تأمین اجتماعی و مقررات مربوط به تعیین مستمری؛ اصل ۲۹ قانون اساسی. <strong>یادداشت تحریریه:</strong> گزارش تحلیلی؛ آمار سال جاری باید از سازمان تأمین اجتماعی و مرکز آمار اخذ شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون تأمین اجتماعی و مقررات مربوط به تعیین مستمری؛ اصل ۲۹ قانون اساسی.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-society-02' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون حمایت از حقوق معلولان؛ به‌ویژه مواد مربوط به آموزش، سلامت و حمایت اجتماعی. <strong>یادداشت تحریریه:</strong> گزارش حقوقی؛ آمار پوشش خدمات باید از سازمان بهزیستی و وزارت آموزش و پرورش اخذ شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون حمایت از حقوق معلولان؛ به‌ویژه مواد مربوط به آموزش، سلامت و حمایت اجتماعی.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-society-04' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون روابط موجر و مستأجر مصوب ۱۳۷۶ و قانون مدنی، مواد اجاره. <strong>یادداشت تحریریه:</strong> گزارش آموزشی؛ برای خبر روز، داده بازار مسکن باید از مرجع رسمی اضافه شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون روابط موجر و مستأجر مصوب ۱۳۷۶ و قانون مدنی، مواد اجاره.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-society-05' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون کار، مواد ۸۵ تا ۹۵؛ مقررات حفاظت فنی و بهداشت کار. <strong>یادداشت تحریریه:</strong> گزارش توضیحی؛ از نسبت دادن بیماری مشخص به کارفرما بدون نظر کارشناسی پرهیز شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون کار، مواد ۸۵ تا ۹۵؛ مقررات حفاظت فنی و بهداشت کار.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-society-06' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> گزارش ۴ دسامبر ۲۰۲۶ درباره تقویت حقوق کارکنان پلتفرمی در اتحادیه اروپا: <a href="https://europeansting.com/2026/12/04/gig-economy-rights-of-platform-workers-reinforced/" rel="nofollow noopener">https://europeansting.com/2026/12/04/gig-economy-rights-of-platform-workers-reinforced/</a> <strong>یادداشت تحریریه:</strong> منبع ثانویه است؛ متن دستورالعمل رسمی اتحادیه اروپا باید پیش از انتشار نهایی بررسی شود.</p>', '<p><strong>منبع و مستندات:</strong> گزارش ۴ دسامبر ۲۰۲۶ درباره تقویت حقوق کارکنان پلتفرمی در اتحادیه اروپا</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-society-07' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> پایگاه رسمی دادگاه اروپایی حقوق بشر، HUDOC؛ پرونده Swedish Dockworkers’ Union v. Sweden، رأی ۳ دسامبر ۲۰۲۶: <a href="https://hudoc.echr.coe.int/" rel="nofollow noopener">https://hudoc.echr.coe.int/</a> <strong>یادداشت تحریریه:</strong> شماره درخواست و متن کامل رأی باید پیش از انتشار از HUDOC استخراج شود.</p>', '<p><strong>منبع و مستندات:</strong> پایگاه رسمی دادگاه اروپایی حقوق بشر، HUDOC؛ پرونده Swedish Dockworkers’ Union v. Sweden، رأی ۳ دسامبر ۲۰۲۶</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-society-08' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون حمایت از حقوق معلولان و مقررات مناسب‌سازی؛ اصل ۲۹ قانون اساسی. <strong>یادداشت تحریریه:</strong> گزارش توضیحی؛ نیازمند داده شهرداری و سازمان بهزیستی برای تبدیل به خبر میدانی.</p>', '<p><strong>منبع و مستندات:</strong> قانون حمایت از حقوق معلولان و مقررات مناسب‌سازی؛ اصل ۲۹ قانون اساسی.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-society-09' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون سازمان نظام پزشکی، مقررات تعرفه خدمات تشخیصی و درمانی و قواعد مسئولیت مدنی. <strong>یادداشت تحریریه:</strong> گزارش آموزشی؛ تعرفه‌های جاری و دستورالعمل‌های وزارت بهداشت باید در نسخه نهایی پیوست شوند.</p>', '<p><strong>منبع و مستندات:</strong> قانون سازمان نظام پزشکی، مقررات تعرفه خدمات تشخیصی و درمانی و قواعد مسئولیت مدنی.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-society-10' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون مدنی، مواد ۴۶۶ به بعد؛ قانون روابط موجر و مستأجر ۱۳۷۶. <strong>یادداشت تحریریه:</strong> راهنمای آموزشی؛ نمونه قرارداد باید با مقررات روز و وضعیت ملک تطبیق داده شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون مدنی، مواد ۴۶۶ به بعد؛ قانون روابط موجر و مستأجر ۱۳۷۶.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-education-01' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون صدور چک با اصلاحات بعدی؛ دستورالعمل‌های بانک مرکزی درباره چک صیادی. <strong>یادداشت تحریریه:</strong> پیش از انتشار، آخرین اصلاحات و رویه اجرایی بانک مرکزی بررسی شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون صدور چک با اصلاحات بعدی؛ دستورالعمل‌های بانک مرکزی درباره چک صیادی.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-education-02' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون حمایت خانواده ۱۳۹۱؛ قانون اجرای احکام مدنی؛ مقررات اجرای اسناد رسمی لازم‌الاجرا. <strong>یادداشت تحریریه:</strong> راهنمای عمومی است و جایگزین بررسی پرونده و مقررات اجرایی جاری نیست.</p>', '<p><strong>منبع و مستندات:</strong> قانون حمایت خانواده ۱۳۹۱؛ قانون اجرای احکام مدنی؛ مقررات اجرای اسناد رسمی لازم‌الاجرا.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-education-03' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون مدنی، باب ارث؛ قانون امور حسبی. <strong>یادداشت تحریریه:</strong> سهم‌الارث به ترکیب وراث و شرایط پرونده وابسته است؛ از ارائه درصد ثابت بدون اطلاعات پرونده پرهیز شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون مدنی، باب ارث؛ قانون امور حسبی.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-education-04' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون بیمه اجباری خسارات واردشده به شخص ثالث مصوب ۱۳۹۵. <strong>یادداشت تحریریه:</strong> راهنمای عمومی؛ سقف تعهدات بیمه باید با آخرین اعلام رسمی تطبیق داده شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون بیمه اجباری خسارات واردشده به شخص ثالث مصوب ۱۳۹۵.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-education-05' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون آیین دادرسی مدنی، مواد ۱۵۶ و بعد؛ مقررات خدمات الکترونیک قضایی. <strong>یادداشت تحریریه:</strong> راهنمای آموزشی؛ شیوه ارسال و هزینه باید با سامانه رسمی خدمات قضایی تطبیق شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون آیین دادرسی مدنی، مواد ۱۵۶ و بعد؛ مقررات خدمات الکترونیک قضایی.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-education-08' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون حمایت از حقوق معلولان؛ کنوانسیون حقوق افراد دارای معلولیت. <strong>یادداشت تحریریه:</strong> گزارش آموزشی؛ نمونه‌های اجرایی داخلی و داده نهادهای مسئول باید افزوده شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون حمایت از حقوق معلولان؛ کنوانسیون حقوق افراد دارای معلولیت.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-education-09' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> دادگاه اروپایی حقوق بشر، HUDOC، پرونده Colcombet and Le Gall Du Tertre v. France، ۳ دسامبر ۲۰۲۶: <a href="https://hudoc.echr.coe.int/" rel="nofollow noopener">https://hudoc.echr.coe.int/</a> <strong>یادداشت تحریریه:</strong> شماره درخواست و متن کامل رأی باید از HUDOC استخراج و نقل‌قول‌ها تطبیق داده شود.</p>', '<p><strong>منبع و مستندات:</strong> دادگاه اروپایی حقوق بشر، HUDOC، پرونده Colcombet and Le Gall Du Tertre v. France، ۳ دسامبر ۲۰۲۶</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-education-10' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> ماده ۳۵ قانون تأمین اجتماعی؛ اطلاعیه سازمان تأمین اجتماعی درباره نیمه دوم ۱۴۰۵. <strong>یادداشت تحریریه:</strong> منبع خبری: <a href="https://mehrnews.com/x3dN4V" rel="nofollow noopener">https://mehrnews.com/x3dN4V</a> ؛ اصل جدول رسمی باید پیوست پرونده تحریریه شود.</p>', '<p><strong>منبع و مستندات:</strong> ماده ۳۵ قانون تأمین اجتماعی؛ اطلاعیه سازمان تأمین اجتماعی درباره نیمه دوم ۱۴۰۵.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-economy-01' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون تجارت الکترونیکی، به‌ویژه مقررات حمایت از مصرف‌کننده؛ قانون حمایت از حقوق مصرف‌کنندگان. <strong>یادداشت تحریریه:</strong> گزارش آموزشی؛ دستورالعمل‌های جاری نماد اعتماد و مراجع رسیدگی باید بازبینی شوند.</p>', '<p><strong>منبع و مستندات:</strong> قانون تجارت الکترونیکی، به‌ویژه مقررات حمایت از مصرف‌کننده؛ قانون حمایت از حقوق مصرف‌کنندگان.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-economy-02' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون مالیات‌های مستقیم؛ قانون پایانه‌های فروشگاهی و سامانه مؤدیان؛ اطلاعیه‌های سازمان امور مالیاتی. <strong>یادداشت تحریریه:</strong> مبالغ، نصاب‌ها و موعدهای سال ۱۴۰۵ باید با آخرین بخشنامه رسمی تکمیل شوند.</p>', '<p><strong>منبع و مستندات:</strong> قانون مالیات‌های مستقیم؛ قانون پایانه‌های فروشگاهی و سامانه مؤدیان؛ اطلاعیه‌های سازمان امور مالیاتی.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-economy-03' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون صدور چک با اصلاحات بعدی؛ دستورالعمل‌های بانک مرکزی درباره سامانه صیاد. <strong>یادداشت تحریریه:</strong> راهنمای آموزشی؛ جزئیات فنی سامانه باید با آخرین راهنمای بانک مرکزی تطبیق شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون صدور چک با اصلاحات بعدی؛ دستورالعمل‌های بانک مرکزی درباره سامانه صیاد.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-economy-04' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون کار، مواد ۸۵ تا ۹۵؛ قانون مسئولیت مدنی؛ شرایط عمومی بیمه‌نامه مسئولیت کارفرما. <strong>یادداشت تحریریه:</strong> گزارش آموزشی؛ شرایط هر شرکت بیمه متفاوت است و نباید پوشش قطعی وعده داده شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون کار، مواد ۸۵ تا ۹۵؛ قانون مسئولیت مدنی؛ شرایط عمومی بیمه‌نامه مسئولیت کارفرما.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-economy-05' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون مدنی و قواعد عمومی قراردادها؛ شرایط عمومی پیمان در قراردادهای مشمول. <strong>یادداشت تحریریه:</strong> گزارش آموزشی؛ شرایط عمومی پیمان فقط در قراردادهای مشمول قابل اعمال است.</p>', '<p><strong>منبع و مستندات:</strong> قانون مدنی و قواعد عمومی قراردادها؛ شرایط عمومی پیمان در قراردادهای مشمول.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-economy-06' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون عملیات بانکی بدون ربا؛ مقررات و بخشنامه‌های بانک مرکزی. <strong>یادداشت تحریریه:</strong> نرخ‌ها و ضوابط جاری باید در زمان انتشار از بانک مرکزی استعلام شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون عملیات بانکی بدون ربا؛ مقررات و بخشنامه‌های بانک مرکزی.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-economy-07' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> کمیسیون اروپا، پیشنهاد Digital Fairness Act، ۱۱ نوامبر ۲۰۲۶: <a href="https://commission.europa.eu/" rel="nofollow noopener">https://commission.europa.eu/</a> <strong>یادداشت تحریریه:</strong> پیشنهاد کمیسیون است؛ وضعیت رسمی فرایند تصویب و متن حقوقی باید به‌روزرسانی شود.</p>', '<p><strong>منبع و مستندات:</strong> کمیسیون اروپا، پیشنهاد Digital Fairness Act، ۱۱ نوامبر ۲۰۲۶</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-economy-09' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> گزارش ۴ دسامبر ۲۰۲۶: <a href="https://europeansting.com/2026/12/04/gig-economy-rights-of-platform-workers-reinforced/" rel="nofollow noopener">https://europeansting.com/2026/12/04/gig-economy-rights-of-platform-workers-reinforced/</a> <strong>یادداشت تحریریه:</strong> منبع ثانویه؛ متن رسمی دستورالعمل اتحادیه اروپا باید در نسخه نهایی بررسی شود.</p>', '<p><strong>منبع و مستندات:</strong> گزارش ۴ دسامبر ۲۰۲۶</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-economy-10' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> اطلاعیه سازمان تأمین اجتماعی درباره دستمزد مقطوع نیمه دوم ۱۴۰۵؛ گزارش مهر: <a href="https://mehrnews.com/x3dN4V" rel="nofollow noopener">https://mehrnews.com/x3dN4V</a> <strong>یادداشت تحریریه:</strong> سناریو آماده ضبط؛ گوینده یا کارشناس واقعی هنوز تعیین نشده است.</p>', '<p><strong>منبع و مستندات:</strong> اطلاعیه سازمان تأمین اجتماعی درباره دستمزد مقطوع نیمه دوم ۱۴۰۵؛ گزارش مهر</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-multimedia-01' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون تجارت الکترونیکی و قانون حمایت از حقوق مصرف‌کنندگان. <strong>یادداشت تحریریه:</strong> طرح اینفوگرافیک آماده تولید؛ نیازمند بازبینی حقوقی پیش از انتشار.</p>', '<p><strong>منبع و مستندات:</strong> قانون تجارت الکترونیکی و قانون حمایت از حقوق مصرف‌کنندگان.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-multimedia-02' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون مدنی، باب اجاره؛ قانون روابط موجر و مستأجر ۱۳۷۶. <strong>یادداشت تحریریه:</strong> مصاحبه هنوز ضبط نشده؛ متن پرسش‌ها نباید به‌عنوان گفت‌وگوی انجام‌شده منتشر شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون مدنی، باب اجاره؛ قانون روابط موجر و مستأجر ۱۳۷۶.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-multimedia-03' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> سامانه ۱۲۴ سازمان حمایت؛ قانون حمایت از حقوق مصرف‌کنندگان. <strong>یادداشت تحریریه:</strong> نیازمند ضبط صفحه از سامانه رسمی و تأیید مسیر جاری پیش از تولید نهایی.</p>', '<p><strong>منبع و مستندات:</strong> سامانه ۱۲۴ سازمان حمایت؛ قانون حمایت از حقوق مصرف‌کنندگان.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-multimedia-04' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> اصل ۲۹ قانون اساسی جمهوری اسلامی ایران. <strong>یادداشت تحریریه:</strong> محتوای متنی آماده؛ گرافیک نهایی باید با متن رسمی قانون تطبیق داده شود.</p>', '<p><strong>منبع و مستندات:</strong> اصل ۲۹ قانون اساسی جمهوری اسلامی ایران.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-multimedia-05' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> اصل ۵۰ قانون اساسی؛ قانون انتشار و دسترسی آزاد به اطلاعات؛ گزارش‌های رسمی سازمان حفاظت محیط زیست. <strong>یادداشت تحریریه:</strong> مصاحبه انجام نشده؛ هیچ پاسخ یا نقل‌قولی به کارشناس نسبت داده نشده است.</p>', '<p><strong>منبع و مستندات:</strong> اصل ۵۰ قانون اساسی؛ قانون انتشار و دسترسی آزاد به اطلاعات؛ گزارش‌های رسمی سازمان حفاظت محیط زیست.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-multimedia-06' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> قانون صدور چک و راهنمای رسمی بانک مرکزی درباره سامانه صیاد. <strong>یادداشت تحریریه:</strong> سناریو آماده؛ رابط گرافیکی باید بر اساس نسخه جاری سامانه تأیید شود.</p>', '<p><strong>منبع و مستندات:</strong> قانون صدور چک و راهنمای رسمی بانک مرکزی درباره سامانه صیاد.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-multimedia-07' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> اصل ۵۰ قانون اساسی؛ گزارش مهر درباره برنامه انتقال آب به گاوخونی، ۱۵ آذر ۱۴۰۵: <a href="https://mehrnews.com/x3dNDS" rel="nofollow noopener">https://mehrnews.com/x3dNDS</a> <strong>یادداشت تحریریه:</strong> تصاویر رویداد باید جداگانه تهیه و تاریخ و مجوزشان ثبت شود.</p>', '<p><strong>منبع و مستندات:</strong> اصل ۵۰ قانون اساسی؛ گزارش مهر درباره برنامه انتقال آب به گاوخونی، ۱۵ آذر ۱۴۰۵</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-multimedia-08' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> دادگاه اروپایی حقوق بشر، پرونده Colcombet and Le Gall Du Tertre v. France، ۳ دسامبر ۲۰۲۶: <a href="https://hudoc.echr.coe.int/" rel="nofollow noopener">https://hudoc.echr.coe.int/</a> <strong>یادداشت تحریریه:</strong> متن رأی و شماره پرونده پیش از ضبط بررسی شود؛ این برنامه هنوز تولید نشده است.</p>', '<p><strong>منبع و مستندات:</strong> دادگاه اروپایی حقوق بشر، پرونده Colcombet and Le Gall Du Tertre v. France، ۳ دسامبر ۲۰۲۶</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-multimedia-10' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> دیوان بین‌المللی دادگستری، پرونده The Gambia v. Myanmar؛ متن و اطلاعیه‌های رسمی: <a href="https://www.icj-cij.org/" rel="nofollow noopener">https://www.icj-cij.org/</a> <strong>یادداشت تحریریه:</strong> منبع رسمی رأی باید مستقیماً بررسی و بندهای استنادی استخراج شود.</p>', '<p><strong>منبع و مستندات:</strong> دیوان بین‌المللی دادگستری، پرونده The Gambia v. Myanmar؛ متن و اطلاعیه‌های رسمی</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-world-01' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> دادگاه اروپایی حقوق بشر، پایگاه HUDOC: <a href="https://hudoc.echr.coe.int/" rel="nofollow noopener">https://hudoc.echr.coe.int/</a> ؛ گزارش زمینه‌ای ۳۰ نوامبر ۲۰۲۶: <a href="https://2eu.brussels/" rel="nofollow noopener">https://2eu.brussels/</a> <strong>یادداشت تحریریه:</strong> آمار پرونده‌های معوق باید از منبع رسمی ECHR تأیید شود.</p>', '<p><strong>منبع و مستندات:</strong> دادگاه اروپایی حقوق بشر، پایگاه HUDOC؛ گزارش زمینه‌ای ۳۰ نوامبر ۲۰۲۶</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-world-02' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> کمیسیون اروپا، ۱۱ نوامبر ۲۰۲۶: <a href="https://commission.europa.eu/" rel="nofollow noopener">https://commission.europa.eu/</a> ؛ گزارش پیشنهاد Digital Fairness Act. <strong>یادداشت تحریریه:</strong> متن رسمی پیشنهاد و وضعیت فرایند تقنینی باید از صفحه کمیسیون و EUR-Lex بازبینی شود.</p>', '<p><strong>منبع و مستندات:</strong> کمیسیون اروپا، ۱۱ نوامبر ۲۰۲۶؛ گزارش پیشنهاد Digital Fairness Act.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-world-04' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> گزارش ۴ دسامبر ۲۰۲۶: <a href="https://europeansting.com/2026/12/04/gig-economy-rights-of-platform-workers-reinforced/" rel="nofollow noopener">https://europeansting.com/2026/12/04/gig-economy-rights-of-platform-workers-reinforced/</a> ؛ اسناد رسمی اتحادیه اروپا درباره کار پلتفرمی. <strong>یادداشت تحریریه:</strong> منبع ثانویه؛ متن رسمی دستورالعمل و قوانین ملی کشورهای عضو باید بررسی شود.</p>', '<p><strong>منبع و مستندات:</strong> گزارش ۴ دسامبر ۲۰۲۶؛ اسناد رسمی اتحادیه اروپا درباره کار پلتفرمی.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-world-05' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> دادگاه اروپایی حقوق بشر، HUDOC، رأی ۳ دسامبر ۲۰۲۶: <a href="https://hudoc.echr.coe.int/" rel="nofollow noopener">https://hudoc.echr.coe.int/</a> <strong>یادداشت تحریریه:</strong> متن کامل و شماره درخواست باید پیش از انتشار استخراج شود.</p>', '<p><strong>منبع و مستندات:</strong> دادگاه اروپایی حقوق بشر، HUDOC، رأی ۳ دسامبر ۲۰۲۶</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-world-06' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
UPDATE articles SET body = REPLACE(body, '<p><strong>منبع و مستندات:</strong> اصل ۵۰ قانون اساسی؛ قانون حفاظت و بهسازی محیط زیست؛ قانون مدیریت پسماند. <strong>یادداشت تحریریه:</strong> گزارش توضیحی؛ نمونه‌های اجرایی باید با اسناد رسمی و بدون ادعای اثبات‌نشده تکمیل شوند.</p>', '<p><strong>منبع و مستندات:</strong> اصل ۵۰ قانون اساسی؛ قانون حفاظت و بهسازی محیط زیست؛ قانون مدیریت پسماند.</p>'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'restored-world-08' AND instr(body, '<strong>یادداشت تحریریه:</strong>') > 0;
