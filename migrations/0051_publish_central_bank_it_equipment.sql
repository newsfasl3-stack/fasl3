-- Migration 0051: publish the hourly headline Shahram selected on 2026-12-09 (18 Azar 1405).
-- Data-only migration: INSERTs only. No schema change; no UPDATE/DELETE of existing rows.
-- Idempotent: INSERT OR IGNORE throughout, so a re-run cannot duplicate rows.
-- Source: the hourly-radar headline delivered at 20:46 Tehran and selected by Shahram (tap "۱"):
--   "بانک مرکزی به بانک‌ها دستور داد تجهیزات فناوری اطلاعات خارجی را کنار بگذارند"
-- Single source: the Banker report of the Central Bank meeting (published 19:07 Tehran, 9 Dec 2026).
-- No second outlet had reported this directive yet at publication time (four searches, 20:50 Tehran).
-- The Banker quotes the Central Bank deputy (Masoud Pashmchi) directly at an official meeting,
-- so the directive is attributed to the Central Bank itself via its own deputy.
-- The editorial-only SEO block is NOT included in any public text.
-- The directive is a supervisory instruction (بخشنامه), not a law passed by parliament:
-- the body says so explicitly in the legal analysis, with no invented article number or penalty.

-- Cited agency (new source row; existing rows untouched).
INSERT OR IGNORE INTO sources (id, title, source_type, url, reliability_note) VALUES
  ('src-hourly-banker', 'بنکر', 'media', 'https://banker.ir/%d8%af%d8%b3%d8%aa%d9%88%d8%b1-%d8%aa%d8%a7%d8%b2%d9%87-%d8%a8%d8%a7%d9%86%da%a9-%d9%85%d8%b1%da%a9%d8%b2%db%8c-%d8%a8%d9%87-%d8%a8%d8%a7%d9%86%da%a9%d9%87%d8%a7%d8%9b-%d8%aa%d8%ac%d9%87/', 'بنکر؛ گزارش مستقیم نشست بانک مرکزی، نشانی مقاله مشخص راستی‌آزمایی شد (واکشی مستقیم، ۹ دسامبر ۲۰۲۶). منبع مقاله: نشست معاون نظام پرداخت و فناوری‌های نوین بانک مرکزی با معاونان فناوری اطلاعات بانک‌ها.');

-- The selected headline as a published article.
INSERT OR IGNORE INTO articles (id, desk_id, title, slug, lead, body, status, seo_title, meta_description, importance_score, image_url, image_alt, image_credit, image_license, image_source_url, published_at, created_at, updated_at) VALUES
  ('hourly-20261209-02', 'desk-economy', 'بانک مرکزی: تجهیزات خارجی بانک‌ها باید کنار بروند؟', 'central-bank-banks-replace-foreign-it-equipment', 'به گزارش فصل سوم، بانک مرکزی از بانک‌ها و مؤسسات اعتباری خواسته است تجهیزات فناوری اطلاعات ساخت کشورهای متخاصم را کنار بگذارند و به‌جای آن از تجهیزات بومی یا تولیدشده در کشورهای غیرمتخاصم استفاده کنند؛ دستوری که در نشست معاون نظام پرداخت و فناوری‌های نوین بانک مرکزی با معاونان فناوری اطلاعات بانک‌ها اعلام شد.', '<p>مسعود پشم‌چی، معاون نظام پرداخت و فناوری‌های نوین بانک مرکزی، در این نشست گفت بانک‌هایی که در مسیر مهاجرت به تجهیزات جایگزین با مشکل فنی یا اجرایی روبه‌رو هستند، می‌توانند برنامه پیشنهادی خود را برای رفع موانع به بانک مرکزی ارائه دهند تا راهکار مناسب برای هر مورد پیدا شود. او راهبرد بانک مرکزی را حرکت به سمت تمرکززدایی از سامانه‌ها دانست و هشدار داد بانک‌ها نباید بدون هماهنگی و به‌صورت مستقل زیرساخت‌های مشابهی ایجاد کنند.</p><p>معاون بانک مرکزی از آغاز بازنگری‌های اساسی در فرایندها، ساختار و معماری این نهاد در حوزه فناوری‌های نوین خبر داد و مشارکت شبکه بانکی را یکی از الزامات پیشبرد این تغییرات دانست؛ نشست‌های مشورتی با نمایندگان بانک‌ها تشکیل شده تا بازطراحی دستورالعمل‌ها و آیین‌نامه‌ها با تجربه فعالان شبکه بانکی انجام شود. در این نشست ارتقای امنیت سایبری، یکپارچه‌سازی کانال تبادل داده‌ها از طریق بانک مرکزی و استقرار نسخه سوم سامانه سیاح هم بررسی شد. پشم‌چی بر حضور مدیران فناوری اطلاعات در هیئت‌مدیره بانک‌ها تأکید کرد تا تصمیم‌های کلان بانکی با لحاظ کردن الزامات فنی و امنیتی گرفته شود.</p><h2>امنیت سامانه‌های بانکی، وظیفه نظارتی بانک مرکزی است</h2><p>بانک مرکزی بر اساس قانون پولی و بانکی کشور، نهاد ناظر بر شبکه بانکی است و می‌تواند برای حفظ ثبات و امنیت نظام پرداخت و خدمات بانکی، به بانک‌ها دستورالعمل بدهد. وقتی زیرساخت فناوری اطلاعات یک بانک به تجهیزاتی وابسته باشد که ساخت کشوری متخاصم است، این وابستگی می‌تواند در شرایط تحریم یا تنش، دسترسی بانک به قطعه و پشتیبانی را قطع کند و خدمات مردم را مختل سازد؛ از همین رو دستور مهاجرت به تجهیزات بومی یا غیرمتخاصم، در چارچوب وظیفه بانک مرکزی برای تأمین پایداری خدمات بانکی و کاهش ریسک فناوری اطلاعات قرار می‌گیرد. البته این دستور یک بخشنامه نظارتی است، نه قانون مصوب مجلس؛ اثر عملی آن به نحوه اجرا، مهلت تعیین‌شده و پیگیری بانک مرکزی بستگی دارد و جزئیات زمان‌بندی و ضمانت اجرای آن هنوز اعلام نشده است.</p><p>آیا بانک‌ها می‌توانند بدون وقفه در خدمات مردم و بدون تحمیل هزینه سنگین، زیرساخت‌های حیاتی خود را به تجهیزات بومی منتقل کنند؟</p>', 'published', 'بانک مرکزی: تجهیزات خارجی بانک‌ها باید کنار بروند؟', 'بانک مرکزی به بانک‌ها دستور داد تجهیزات فناوری اطلاعات ساخت کشورهای متخاصم را کنار بگذارند و به تجهیزات بومی مهاجرت کنند. تحلیل حقوقی را بخوانید.', 80, 'https://upload.wikimedia.org/wikipedia/commons/8/8c/CERN_Computer_Center_03.jpg', 'تجهیزات ذخیره‌سازی داده در یک مرکز رایانه‌ای', 'سیمون والدهر، CC BY-SA 4.0', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:CERN_Computer_Center_03.jpg', '2026-12-09T17:20:00Z', '2026-12-09T17:20:00Z', '2026-12-09T17:20:00Z');

-- Link the article to its cited agency.
INSERT OR IGNORE INTO article_sources (article_id, source_id, note) VALUES
  ('hourly-20261209-02', 'src-hourly-banker', NULL);

-- One audit row for the published article.
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES
  ('publish-0051-hourly-20261209-02', NULL, 'article_published', 'article', 'hourly-20261209-02', '{"migration": "0051", "title": "بانک مرکزی: تجهیزات خارجی بانک‌ها باید کنار بروند؟", "image_licensed": true}');
