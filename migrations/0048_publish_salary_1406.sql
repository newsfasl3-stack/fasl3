-- Migration 0048: publish the hourly headline Shahram selected on 2026-12-09 (18 Azar 1405).
-- Data-only migration: INSERTs only. No schema change; no UPDATE/DELETE of existing rows.
-- Idempotent: INSERT OR IGNORE throughout, so a re-run cannot duplicate rows.
-- Source: the hourly-radar headline delivered at 14:51 Tehran and selected by Shahram (tap "۱"):
--   "پیشنهاد افزایش ۵۵ درصدی حقوق کارمندان و بازنشستگان در سال ۱۴۰۶ روی میز مجلس"
-- The editorial-only SEO block is NOT included in any public text.
-- The article is a proposal under review, not a final decision: the government proposed
-- 35% in the 1406 budget bill and parliament wants the reverse-stepped formula instead.
-- The body says so explicitly in the legal analysis and the caution.

-- Cited agencies (new source rows; existing rows untouched).
INSERT OR IGNORE INTO sources (id, title, source_type, url, reliability_note) VALUES
  ('src-hourly-eghtesaad24', 'اقتصاد۲۴', 'media', 'https://eghtesaad24.ir/fa/news/390592/پیشنهاد-افزایش-55-درصدی-حقوق-کارمندان-و-بازنشستگان-در-سال-1406-روی-میز-مجلس', 'اقتصاد۲۴؛ نشانی مقاله مشخص راستی‌آزمایی شد (واکشی مستقیم، ۹ دسامبر ۲۰۲۶). منبع مقاله: فرارو.'),
  ('src-hourly-iranestekhdam', 'ایران استخدام', 'media', 'https://iranestekhdam.ir/%D9%BE%D8%A7%D9%81%D8%B4%D8%A7%D8%B1%DB%8C-%D9%85%D8%AC%D9%84%D8%B3-%D8%AF%D8%B1%D8%A8%D8%A7%D8%B1%D9%87-%D8%A7%D9%81%D8%B2%D8%A7%DB%8C%D8%B4-%D8%AD%D9%82%D9%88%D9%82-%DB%B1%DB%B4%DB%B0%DB%B6-%DA%A9%D8%A7%D8%B1%D9%85%D9%86%D8%AF%D8%A7%D9%86', 'ایران استخدام به نقل از قدس آنلاین؛ نشانی راستی‌آزمایی شد (۹ دسامبر ۲۰۲۶).');

-- The selected headline as a published article.
INSERT OR IGNORE INTO articles (id, desk_id, title, slug, lead, body, status, seo_title, meta_description, importance_score, image_url, image_alt, image_credit, image_license, image_source_url, published_at, created_at, updated_at) VALUES
  ('hourly-20261209-01', 'desk-economy', 'افزایش حقوق کارمندان در سال ۱۴۰۶؛ ۳۵ درصد دولت یا ۵۵ درصد مجلس؟', 'salary-increase-1406-parliament-55-percent', 'به گزارش فصل سوم، دولت در لایحه بودجه ۱۴۰۶ افزایش ۳۵ درصدی حقوق کارمندان و بازنشستگان کشوری و لشکری را پیشنهاد کرده و کف حقوق را حدود ۲۵ میلیون تومان گذاشته است؛ اما مجلس مخالف است و فرمول پلکانی معکوس سال ۱۴۰۵ را می‌خواهد؛ فرمولی که حقوق حداقل‌بگیران را ۵۵ درصد بالا می‌برد.', '<p>رشد دستمزد کارمندان دولت هر سال در قالب لایحه بودجه به مجلس می‌رود و پس از بررسی و توافق دولت و مجلس تصویب می‌شود. پیشنهاد ۳۵ درصدی با واکنش منفی کمیسیون تلفیق بودجه و کمیسیون اجتماعی روبه‌رو شد؛ نمایندگان می‌گویند با کلیات این رقم مخالف‌اند و بدون اصلاح، اجازه تصویب آن را نمی‌دهند. محور اعتراض، فاصله رقم پیشنهادی با نرخ تورم واقعی است؛ مرکز آمار و بانک مرکزی، تورم را ۸۵ تا ۹۰ درصد اعلام کرده‌اند و سال گذشته هم تورم اسفند به حدود ۷۰ درصد رسیده بود.</p><p>مجلس می‌خواهد فرمول سال ۱۴۰۵ را دوباره اجرا کند؛ سال گذشته دولت افزایش ۲۰ درصدی پیشنهاد کرده بود، اما نمایندگان فرمول پلکانی معکوس را جایگزین کردند و افزایش حقوق از ۲۰ درصد برای درآمدهای بالا تا ۴۵ درصد برای حداقل‌بگیران متغیر شد. در این فرمول، اول یک رقم ثابت به همه حقوق‌ها اضافه و بعد درصد مشخصی اعمال می‌شود؛ همین رقم ثابت باعث می‌شود سهم افزایش حداقل‌بگیر، درصدی بالاتر از حقوق‌بگیر بالا باشد. نمایندگان گفته‌اند اگر لایحه اصلاح نشود، در بررسی جزئیات بودجه در تلفیق و صحن علنی، همین فرمول را جایگزین ۳۵ درصد می‌کنند.</p><h2>افزایش حقوق باید متناسب با تورم باشد</h2><p>ماده ۱۲۵ قانون مدیریت خدمات کشوری می‌گوید دولت مکلف است ضرایب حقوق کارمندان و بازنشستگان را هر سال حداقل به اندازه نرخ تورم اعلامی بانک مرکزی افزایش دهد. یعنی افزایش ۳۵ درصدی در برابر تورمی نزدیک به ۹۰ درصد، رشد درآمد کارمندان را به حدود یک‌سوم رشد قیمت‌ها می‌رساند و قدرت خرید آن‌ها را کم می‌کند. البته رقم نهایی هنوز مشخص نیست و پس از بررسی در کمیسیون تلفیق و تصویب در صحن علنی تعیین می‌شود؛ تا آن زمان، نه رقم دولت قطعی است و نه پیشنهاد مجلس.</p><p>سرنوشت حقوق میلیون‌ها کارمند و بازنشسته حالا به کشمکش دولت و مجلس بر سر یک عدد گره خورده است؛ باید دید کدام عدد پیروز می‌شود — ۳۵ درصد دولت، یا فرمول پلکانی مجلس؟</p>', 'published', 'افزایش حقوق کارمندان در سال ۱۴۰۶؛ ۳۵ درصد دولت یا ۵۵ درصد مجلس؟', 'دولت افزایش ۳۵ درصدی حقوق کارمندان و بازنشستگان در بودجه ۱۴۰۶ را پیشنهاد کرده است؛ مجلس مخالف است و فرمول پلکانی معکوس را می‌خواهد. تحلیل حقوقی را بخوانید.', 80, 'https://upload.wikimedia.org/wikipedia/commons/f/f4/Iran_parliament_3.jpg', 'ساختمان مجلس شورای اسلامی در میدان بهارستان تهران', 'مانفی، CC BY-SA 4.0', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Iran_parliament_3.jpg', '2026-12-09T11:27:00Z', '2026-12-09T11:27:00Z', '2026-12-09T11:27:00Z');

-- Link the article to its cited agencies.
INSERT OR IGNORE INTO article_sources (article_id, source_id, note) VALUES
  ('hourly-20261209-01', 'src-hourly-eghtesaad24', NULL),
  ('hourly-20261209-01', 'src-hourly-iranestekhdam', NULL);

-- One audit row for the published article.
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES
  ('publish-0048-hourly-20261209-01', NULL, 'article_published', 'article', 'hourly-20261209-01', '{"migration": "0048", "title": "افزایش حقوق کارمندان در سال ۱۴۰۶؛ ۳۵ درصد دولت یا ۵۵ درصد مجلس؟", "image_licensed": true}');
