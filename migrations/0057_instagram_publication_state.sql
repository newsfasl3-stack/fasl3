-- بخش اینستاگرام در ارتباطات و کانال‌ها (دستور شهرام، ۲۲ آذر ۱۴۰۵):
-- بانک اطلاعاتی وضعیت انتشار اینستاگرام @faslsevom در پنل.
-- داده آغازین از سوابق راستی‌آزمایی‌شده خط لوله انتشار گروهی است:
-- فهرست ۴۱ خبر و گزارش انتشار با ۱۸ مورد موفق (شناسه رسانه ثبت‌شده).
-- تاریخ انتشار در سطح روز ثبت شده است (پنج خبر نخست تا ۱۹ آذر ۱۴۰۵
-- زنده و بررسی‌شده، بقیه در اجرای ۲۰ آذر ۱۴۰۵)؛ ساعت دقیق در سوابق
-- محلی موجود نیست و ساخته نشده است. حساب از ۲۱ آذر ۱۴۰۵ با خطای
-- 403 «Instagram Account Action Required» محدود است و آزمایش
-- کنترل‌شده ۲۲ آذر ۱۴۰۵ نیز با همان خطا متوقف شد.
CREATE TABLE IF NOT EXISTS instagram_account_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  username TEXT NOT NULL DEFAULT 'faslsevom',
  status TEXT NOT NULL DEFAULT 'unknown' CHECK (status IN ('active','restricted','unknown')),
  restricted_since TEXT,
  last_attempt_at TEXT,
  last_attempt_result TEXT,
  last_attempt_slug TEXT,
  note TEXT,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS instagram_publications (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  desk TEXT,
  article_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('published','pending','failed')),
  media_id TEXT,
  published_at TEXT,
  caption_len INTEGER,
  last_error TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_instagram_publications_status
  ON instagram_publications (status, sort_order);

INSERT OR IGNORE INTO instagram_account_state
  (id, username, status, restricted_since, last_attempt_at, last_attempt_result, last_attempt_slug, note, updated_at)
VALUES
  (1, 'faslsevom', 'restricted', '2026-12-12', '2026-12-13',
   'HTTP 403 Instagram Account Action Required — انتشار مسدود شد و چیزی منتشر نشد',
   'editorial-draft-education-07',
   'رفع محدودیت فقط با اقدام مدیر حساب در اپ اینستاگرام ممکن است؛ تلاش مجدد تا آن زمان متوقف است.',
   '2026-12-13T17:30:00.000Z');

INSERT OR IGNORE INTO instagram_publications
  (slug, title, desk, article_url, status, media_id, published_at, caption_len, last_error, sort_order, updated_at)
VALUES
('central-bank-banks-replace-foreign-it-equipment','بانک مرکزی: تجهیزات خارجی بانک‌ها باید کنار بروند؟','economy','https://faslesevom.ir/news/central-bank-banks-replace-foreign-it-equipment','published','18132778555847580','2026-12-10',1993,NULL,0,'2026-12-13T17:30:00.000Z'),
('central-bank-lifts-10k-euro-cash-limit','رفع محدودیت نگهداری ارز؛ سقف ۱۰ هزار یورو برداشته شد','economy','https://faslesevom.ir/news/central-bank-lifts-10k-euro-cash-limit','published','18137130214835762','2026-12-10',1940,NULL,1,'2026-12-13T17:30:00.000Z'),
('editorial-draft-economy-01','مبنای حق‌بیمه ۳۲۲ فعالیت صنفی در نیمه دوم سال ۱۴۰۵ تغییر می‌کند؛ کارفرمایان باید فهرست بیمه را تطبیق دهند','economy','https://faslesevom.ir/news/editorial-draft-economy-01','published','18151097581586833','2026-12-10',1864,NULL,2,'2026-12-13T17:30:00.000Z'),
('editorial-draft-economy-02','فروش اینترنتی؛ قیمت نهایی، شرایط تحویل و هویت فروشنده باید پیش از خرید روشن باشد','economy','https://faslesevom.ir/news/editorial-draft-economy-02','published','18086330885708111','2026-12-10',89,NULL,3,'2026-12-13T17:30:00.000Z'),
('editorial-draft-economy-03','مالیات کسب‌وکارهای کوچک؛ تکلیف هر مؤدی را از پرونده مالیاتی و مقررات همان سال بررسی کنید','economy','https://faslesevom.ir/news/editorial-draft-economy-03','published','18122710484007795','2026-12-10',89,NULL,4,'2026-12-13T17:30:00.000Z'),
('editorial-draft-economy-04','چک صیادی در معامله تجاری؛ ثبت و تطبیق اطلاعات را پیش از تحویل کالا انجام دهید','economy','https://faslesevom.ir/news/editorial-draft-economy-04','published','17889268488511021','2026-12-11',1919,NULL,5,'2026-12-13T17:30:00.000Z'),
('editorial-draft-economy-05','بیمه مسئولیت کارفرما؛ پوشش بیمه‌ای جایگزین تکلیف ایمنی محیط کار نیست','economy','https://faslesevom.ir/news/editorial-draft-economy-05','published','18122675792053612','2026-12-11',1966,NULL,6,'2026-12-13T17:30:00.000Z'),
('editorial-draft-economy-06','قرارداد پیمانکاری؛ دامنه کار، تغییرات، زمان تحویل و صورت‌وضعیت را دقیق بنویسید','economy','https://faslesevom.ir/news/editorial-draft-economy-06','published','18107982521564297','2026-12-11',1889,NULL,7,'2026-12-13T17:30:00.000Z'),
('editorial-draft-economy-07','تسهیلات بانکی؛ مبلغ خالص دریافتی و شروط قرارداد را پیش از امضا محاسبه کنید','economy','https://faslesevom.ir/news/editorial-draft-economy-07','published','18040208957854880','2026-12-11',1877,NULL,8,'2026-12-13T17:30:00.000Z'),
('editorial-draft-economy-08','حقوق سهام‌دار اقلیت در شرکت سهامی؛ حق رأی و اطلاعات با رعایت تشریفات قانونی قابل پیگیری است','economy','https://faslesevom.ir/news/editorial-draft-economy-08','published','18014259719780134','2026-12-11',1924,NULL,9,'2026-12-13T17:30:00.000Z'),
('editorial-draft-economy-09','کمیسیون اروپا پیشنهاد «قانون عدالت دیجیتال» را ارائه کرد؛ مقابله با الگوهای فریبنده و لغو دشوار اشتراک','economy','https://faslesevom.ir/news/editorial-draft-economy-09','published','18122071657789915','2026-12-11',1642,NULL,10,'2026-12-13T17:30:00.000Z'),
('editorial-draft-economy-10','قواعد جدید کار پلتفرمی در اروپا؛ هزینه انطباق کسب‌وکارها به تشخیص درست رابطه کاری وابسته است','economy','https://faslesevom.ir/news/editorial-draft-economy-10','published','18002552703046300','2026-12-11',1646,NULL,11,'2026-12-13T17:30:00.000Z'),
('editorial-draft-education-01','قرارداد اجاره قابل استناد چگونه تنظیم می‌شود؟ مشخصات، مدت، مبلغ و صورت‌جلسه تحویل','education-public','https://faslesevom.ir/news/editorial-draft-education-01','published','18135799657687555','2026-12-11',1965,NULL,12,'2026-12-13T17:30:00.000Z'),
('editorial-draft-education-02','چک برگشتی؛ پس از دریافت گواهی عدم پرداخت چه مسیرهایی پیش روی دارنده است؟','education-public','https://faslesevom.ir/news/editorial-draft-education-02','published','18138418609669871','2026-12-11',1870,NULL,13,'2026-12-13T17:30:00.000Z'),
('editorial-draft-education-03','مطالبه مهریه؛ تفاوت اجرای ثبت و مسیر قضایی را پیش از اقدام بررسی کنید','education-public','https://faslesevom.ir/news/editorial-draft-education-03','published','18086163431341492','2026-12-11',1905,NULL,14,'2026-12-13T17:30:00.000Z'),
('editorial-draft-education-04','تقسیم ارث؛ ابتدا وراث و دیون ترکه مشخص می‌شوند، سپس نوبت تقسیم می‌رسد','education-public','https://faslesevom.ir/news/editorial-draft-education-04','published','18005059610817005','2026-12-11',1876,NULL,15,'2026-12-13T17:30:00.000Z'),
('editorial-draft-education-05','تصادف رانندگی و مطالبه خسارت؛ گزارش، بیمه‌نامه و مدارک هزینه را نگه دارید','education-public','https://faslesevom.ir/news/editorial-draft-education-05','published','18120169361330912','2026-12-11',1995,NULL,16,'2026-12-13T17:30:00.000Z'),
('editorial-draft-education-06','اعتراض به رأی؛ مهلت و مرجع صالح را از نوع رأی و ابلاغیه تشخیص دهید','education-public','https://faslesevom.ir/news/editorial-draft-education-06','published','18102717029442276','2026-12-11',1961,NULL,17,'2026-12-13T17:30:00.000Z'),
('editorial-draft-education-07','شکایت از تصمیم اداری؛ ابتدا صلاحیت دیوان عدالت اداری و مرجع اعتراض را بررسی کنید','education-public','https://faslesevom.ir/news/editorial-draft-education-07','pending',NULL,NULL,NULL,'HTTP 403 Instagram Account Action Required (آخرین تلاش ۲۲ آذر ۱۴۰۵)',18,'2026-12-13T17:30:00.000Z'),
('editorial-draft-education-08','اظهارنامه رسمی؛ ابزار اعلام مطالبه و ثبت موضع حقوقی پیش از طرح دعوا','education-public','https://faslesevom.ir/news/editorial-draft-education-08','pending',NULL,NULL,NULL,NULL,19,'2026-12-13T17:30:00.000Z'),
('editorial-draft-education-09','دسترسی برابر به خدمات حقوقی برای افراد دارای معلولیت؛ مانع فقط پله‌های ساختمان نیست','education-public','https://faslesevom.ir/news/editorial-draft-education-09','pending',NULL,NULL,NULL,NULL,20,'2026-12-13T17:30:00.000Z'),
('editorial-draft-education-10','آزادی بیان رسانه‌ای در رویه دادگاه اروپایی؛ سنجش تناسب محدودیت و مسئولیت انتشار','education-public','https://faslesevom.ir/news/editorial-draft-education-10','pending',NULL,NULL,NULL,NULL,21,'2026-12-13T17:30:00.000Z'),
('editorial-draft-rights-03','ابلاغ دستور پرداخت کامل غرامت مرخصی زایمان به بیمه‌شدگان واجد شرایط','rights','https://faslesevom.ir/news/editorial-draft-rights-03','pending',NULL,NULL,NULL,NULL,22,'2026-12-13T17:30:00.000Z'),
('editorial-draft-rights-10','اصل ۲۹ قانون اساسی؛ تأمین اجتماعی حق همگانی و تعهد دولت در چارچوب قانون است','rights','https://faslesevom.ir/news/editorial-draft-rights-10','pending',NULL,NULL,NULL,NULL,23,'2026-12-13T17:30:00.000Z'),
('editorial-draft-society-01','قرارداد پیمانکاری، مسئولیت کارفرمای اصلی در برابر حقوق قانونی کارگر را از میان نمی‌برد','society','https://faslesevom.ir/news/editorial-draft-society-01','pending',NULL,NULL,NULL,NULL,24,'2026-12-13T17:30:00.000Z'),
('editorial-draft-society-03','حق آموزش کودکان؛ ثبت‌نام مدرسه به‌تنهایی دسترسی برابر را تضمین نمی‌کند','society','https://faslesevom.ir/news/editorial-draft-society-03','pending',NULL,NULL,NULL,NULL,25,'2026-12-13T17:30:00.000Z'),
('editorial-draft-society-06','سلامت روان در محیط کار؛ تکلیف ایمنی شغلی فقط به تجهیزات حفاظت فردی محدود نیست','society','https://faslesevom.ir/news/editorial-draft-society-06','pending',NULL,NULL,NULL,NULL,26,'2026-12-13T17:30:00.000Z'),
('editorial-draft-society-08','دادگاه اروپایی حقوق بشر محدودیت ناشی از تقدم قرارداد جمعی را نقض آزادی تشکل ندانست','society','https://faslesevom.ir/news/editorial-draft-society-08','pending',NULL,NULL,NULL,NULL,27,'2026-12-13T17:30:00.000Z'),
('editorial-draft-society-09','دسترس‌پذیری خدمات شهری برای سالمندان؛ از پیاده‌رو ایمن تا حمل‌ونقل قابل استفاده','society','https://faslesevom.ir/news/editorial-draft-society-09','pending',NULL,NULL,NULL,NULL,28,'2026-12-13T17:30:00.000Z'),
('editorial-draft-society-10','حقوق بیمار در مراکز درمانی خصوصی؛ اطلاع از هزینه و رضایت آگاهانه پیش از مداخله','society','https://faslesevom.ir/news/editorial-draft-society-10','pending',NULL,NULL,NULL,NULL,29,'2026-12-13T17:30:00.000Z'),
('editorial-draft-world-01','دیوان بین‌المللی دادگستری مسئولیت میانمار در نسل‌کشی روهینگیا را احراز کرد','world','https://faslesevom.ir/news/editorial-draft-world-01','pending',NULL,NULL,NULL,NULL,30,'2026-12-13T17:30:00.000Z'),
('editorial-draft-world-02','پرونده‌های لهستان در دادگاه اروپایی؛ استقلال دادگاه و شیوه انتصاب قضات محور اختلاف است','world','https://faslesevom.ir/news/editorial-draft-world-02','pending',NULL,NULL,NULL,NULL,31,'2026-12-13T17:30:00.000Z'),
('editorial-draft-world-04','پیشنهاد قانون عدالت دیجیتال اروپا؛ حمایت از مصرف‌کننده در برابر طراحی فریبنده خدمات آنلاین','world','https://faslesevom.ir/news/editorial-draft-world-04','pending',NULL,NULL,NULL,NULL,32,'2026-12-13T17:30:00.000Z'),
('editorial-draft-world-05','دستورالعمل کار پلتفرمی اتحادیه اروپا؛ دولت‌ها باید وضعیت استخدامی را بر پایه واقعیت رابطه تعیین کنند','world','https://faslesevom.ir/news/editorial-draft-world-05','pending',NULL,NULL,NULL,NULL,33,'2026-12-13T17:30:00.000Z'),
('editorial-draft-world-06','آزادی بیان و مسئولیت رسانه؛ معیارهای دادگاه اروپایی برای سنجش محدودیت‌های انتشار','world','https://faslesevom.ir/news/editorial-draft-world-06','pending',NULL,NULL,NULL,NULL,34,'2026-12-13T17:30:00.000Z'),
('editorial-draft-world-08','اصل پنجاهم قانون اساسی؛ حفاظت از محیط زیست وظیفه عمومی و معیار ارزیابی تصمیم‌های توسعه‌ای است','world','https://faslesevom.ir/news/editorial-draft-world-08','pending',NULL,NULL,NULL,NULL,35,'2026-12-13T17:30:00.000Z'),
('parliament-tougher-penalties-illegal-crypto-mining','استخراج غیرمجاز رمزارز؛ مجلس مجازات ماینرها را تشدید کرد','rights','https://faslesevom.ir/news/parliament-tougher-penalties-illegal-crypto-mining','pending',NULL,NULL,NULL,NULL,36,'2026-12-13T17:30:00.000Z'),
('salary-increase-1406-parliament-55-percent','افزایش حقوق کارمندان در سال ۱۴۰۶؛ ۳۵ درصد دولت یا ۵۵ درصد مجلس؟','economy','https://faslesevom.ir/news/salary-increase-1406-parliament-55-percent','pending',NULL,NULL,NULL,NULL,37,'2026-12-13T17:30:00.000Z'),
('school-online-right-to-education-children','وقتی مدرسه غیرحضوری می‌شود، حق آموزش فرزندم چه می‌شود؟','education-public','https://faslesevom.ir/news/school-online-right-to-education-children','pending',NULL,NULL,NULL,NULL,38,'2026-12-13T17:30:00.000Z'),
('supreme-court-precedent-property-compensation-current-value','رأی وحدت رویه دیوان عالی؛ غرامت مستحق‌للغیر به قیمت روز','rights','https://faslesevom.ir/news/supreme-court-precedent-property-compensation-current-value','pending',NULL,NULL,NULL,NULL,39,'2026-12-13T17:30:00.000Z'),
('vehicle-transfer-tax-calculation-year-of-manufacture','مالیات نقل‌وانتقال خودرو؛ سال تولید جای قیمت کارخانه را گرفت','rights','https://faslesevom.ir/news/vehicle-transfer-tax-calculation-year-of-manufacture','pending',NULL,NULL,NULL,NULL,40,'2026-12-13T17:30:00.000Z');
