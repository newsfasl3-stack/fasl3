-- ساختار تشکیلاتی و ارتباطی پایگاه خبری فصل سوم
CREATE TABLE IF NOT EXISTS org_units (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  unit_type TEXT NOT NULL CHECK (unit_type IN ('executive','editorial','network','oversight','coordination')),
  parent_id TEXT REFERENCES org_units(id) ON DELETE SET NULL,
  linked_desk_id TEXT REFERENCES desks(id) ON DELETE SET NULL,
  mission TEXT NOT NULL,
  responsibilities_json TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS org_unit_members (
  id TEXT PRIMARY KEY,
  org_unit_id TEXT NOT NULL REFERENCES org_units(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  appointed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(org_unit_id,user_id,role_id)
);
CREATE TABLE IF NOT EXISTS org_unit_telegram_groups (
  id TEXT PRIMARY KEY,
  org_unit_id TEXT NOT NULL REFERENCES org_units(id) ON DELETE CASCADE,
  chat_id TEXT NOT NULL,
  chat_title TEXT,
  group_purpose TEXT NOT NULL DEFAULT 'coordination',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(org_unit_id,chat_id)
);
CREATE INDEX IF NOT EXISTS idx_org_units_parent ON org_units(parent_id,is_active,sort_order);
CREATE INDEX IF NOT EXISTS idx_org_members_user ON org_unit_members(user_id);
CREATE INDEX IF NOT EXISTS idx_org_telegram_unit ON org_unit_telegram_groups(org_unit_id,is_active);

INSERT OR IGNORE INTO roles(id,code,title) VALUES
 ('role-managing-director','managing_director','مدیر مسئول'),
 ('role-development-manager','development_manager','مدیر توسعه و برنامه‌ریزی'),
 ('role-finance-support-manager','finance_support_manager','مدیر مالی و پشتیبانی'),
 ('role-research-evaluation-manager','research_evaluation_manager','مدیر پژوهش و ارزیابی'),
 ('role-provincial-coordinator','provincial_coordinator','رابط استانی'),
 ('role-dept-citizenship-editor','dept_citizenship_editor','دبیر دپارتمان حقوق شهروندی'),
 ('role-dept-society-editor','dept_society_editor','دبیر دپارتمان حقوق و جامعه'),
 ('role-dept-education-editor','dept_education_editor','دبیر دپارتمان آموزش و مشاوره حقوقی عمومی'),
 ('role-dept-business-editor','dept_business_editor','دبیر دپارتمان حقوق کسب‌وکار، نوآوری و اقتصاد'),
 ('role-dept-multimedia-editor','dept_multimedia_editor','دبیر دپارتمان چندرسانه‌ای و شبکه‌های اجتماعی'),
 ('role-provincial-reporter','provincial_reporter','خبرنگار استانی'),
 ('role-volunteer-writer','volunteer_writer','نویسنده و همکار افتخاری'),
 ('role-scientific-collaborator','scientific_collaborator','همکار علمی و پژوهشی'),
 ('role-auditor','auditor','بازرس'),
 ('role-finance-officer','finance_officer','کارشناس مالی و تسویه'),
 ('role-technical-support','technical_support','پشتیبان فنی و زیرساخت'),
 ('role-multimedia-producer','multimedia_producer','تهیه‌کننده چندرسانه‌ای');

INSERT OR IGNORE INTO desks(id,code,title,description) VALUES
 ('desk-education-public','education-public','آموزش و مشاوره حقوقی عمومی','آموزش عمومی حقوق به زبان ساده؛ محتوای این میز جایگزین مشاوره اختصاصی پرونده نیست.');

INSERT OR IGNORE INTO org_units(id,code,title,unit_type,parent_id,linked_desk_id,mission,responsibilities_json,sort_order) VALUES
 ('org-managing-director','managing-director','مدیر مسئول','executive',NULL,NULL,'راهبری کلان پایگاه در چارچوب اساسنامه و مصوبات شورای سیاست‌گذاری.','["نظارت بر عملکرد ارکان اجرایی و تحریریه","تصویب امور مالی و مأموریت‌های موضوع دستورالعمل","ارائه گزارش به شورای سیاست‌گذاری"]',1),
 ('org-development','development-planning','مدیریت توسعه و برنامه‌ریزی','executive','org-managing-director',NULL,'توسعه شبکه استانی، هماهنگی اجرایی و برنامه‌ریزی محتوایی.','["ارتباط با کانون‌های وکلا و توسعه شبکه خبرنگاران استانی","هماهنگی تقویم محتوایی دپارتمان‌ها","تدوین طرح‌های توسعه و گزارش‌های دوره‌ای","برگزاری نشست‌های هم‌اندیشی"]',10),
 ('org-finance-support','finance-support','مدیریت مالی و پشتیبانی','executive','org-managing-director',NULL,'پشتیبانی مالی، اداری، فنی و زیرساختی پایگاه.','["مدیریت پرداخت مبتنی بر اثر و تسویه ماهانه با تأیید سردبیر","نگهداری وب‌سایت، امنیت، سئو و زیرساخت پخش آنلاین","بایگانی قراردادها، اسناد و تنخواه","رزرو و تسویه هزینه مأموریت‌ها حداکثر ظرف پنج روز کاری پس از تأیید و دریافت اسناد"]',20),
 ('org-research-evaluation','research-evaluation','مدیریت پژوهش و ارزیابی','executive','org-managing-director',NULL,'پایش علمی و ارزیابی اثربخشی محتوایی و حقوقی پایگاه.','["پایش رویه‌های قضایی و تحولات تقنینی","سنجش بازخورد و اثربخشی مطالب","تبدیل مسائل روز به بسته‌های پژوهشی","تهیه گزارش‌های راهبردی دوره‌ای و سالانه"]',30),
 ('org-editorial','editorial-office','تحریریه و سردبیر','editorial','org-managing-director',NULL,'اداره حرفه‌ای تحریریه، برنامه‌ریزی، پالایش و انتشار محتوا.','["تعیین اولویت‌های محتوایی و تقویم ماهانه","نظارت بر صحت، منابع، دقت حقوقی و کیفیت نگارش","تصمیم نهایی درباره زمان و قالب انتشار","مدیریت اصلاح و تصحیح مطالب"]',40),
 ('org-dept-citizenship','department-citizenship','دپارتمان حقوق شهروندی','editorial','org-editorial','desk-rights','رصد و تبیین حقوق ملت و اصول فصل سوم قانون اساسی.','["حق دادخواهی، آزادی بیان، امنیت قضایی و حقوق متهم","بررسی تصمیمات و احکام از منظر حقوق شهروندی","گزارش‌های میدانی استانی"]',50),
 ('org-dept-society','department-law-society','دپارتمان حقوق و جامعه','editorial','org-editorial','desk-society','تحلیل حقوقی رویدادها و مسائل جاری جامعه.','["تحلیل حقوقی رویدادهای روز","مصاحبه با حقوقدانان و کارشناسان مستقل","یادداشت‌های انتقادی و تبیین قانونی مسائل"]',60),
 ('org-dept-education','department-public-education','دپارتمان آموزش و مشاوره حقوقی عمومی','editorial','org-editorial','desk-education-public','ارتقای سواد حقوقی عمومی و انتقال مفاهیم به زبان ساده و کاربردی.','["راهنماهای عمومی معاملات، چک، اجاره، خانواده، کار و فضای مجازی","تبیین مشاوره پیشگیرانه و نقش وکیل","عدم ارائه پاسخ اختصاصی جایگزین بررسی پرونده"]',70),
 ('org-dept-business','department-business-innovation-economy','دپارتمان حقوق کسب‌وکار، نوآوری و اقتصاد','editorial','org-editorial','desk-economy','بررسی چالش‌های حقوقی فعالان اقتصادی، شرکت‌ها و کسب‌وکارها.','["تحلیل قوانین اقتصادی، تجاری، مالیاتی و کار","گزارش موانع حقوقی تولید و تجارت","تحلیل آثار مقررات جدید و راهکارهای تخصصی"]',80),
 ('org-dept-multimedia','department-multimedia-social','دپارتمان چندرسانه‌ای و شبکه‌های اجتماعی','editorial','org-editorial','desk-multimedia','بازآفرینی محتوای تحریریه در قالب‌های دیداری و شنیداری.','["تولید ویدیو، پادکست، تصویرنوشته و اینفوگرافیک","بازآفرینی مطالب برای تلگرام، اینستاگرام، ایتا و سایر بسترها"]',90),
 ('org-provincial-network','provincial-reporters-network','شبکه خبرنگاران استانی','network','org-development',NULL,'پوشش سراسری مسائل حقوقی و اجتماعی استان‌ها با همکاری کانون‌های وکلا.','["جذب خبرنگاران حقوقی-اجتماعی با رعایت صلاحیت و عدم تعارض منافع","ثبت سوژه و گزارش استانی و ارجاع به دپارتمان تخصصی","همکاری حق‌التحریری و غیر استخدامی","تسویه بر اساس اثر تولیدی و منتشرشده"]',100),
 ('org-newsroom','online-newsroom','اتاق خبر آنلاین','coordination','org-editorial',NULL,'هماهنگی هفتگی سردبیر، مدیر توسعه، دبیران و رابطین استانی.','["سفارش سوژه و تعیین مهلت","هماهنگی جلسات آنلاین","پیگیری تقویم و وضعیت مأموریت‌ها"]',110),
 ('org-auditor','auditor-office','بازرس','oversight','org-managing-director',NULL,'نظارت مستقل بر امور مالی، اداری، معاملاتی و انطباق فعالیت‌ها.','["دسترسی به اسناد مالی، قراردادها و دفاتر","تهیه گزارش‌های نظارتی دوره‌ای و سالانه","ارائه گزارش به مدیر مسئول و شورای سیاست‌گذاری"]',120);
