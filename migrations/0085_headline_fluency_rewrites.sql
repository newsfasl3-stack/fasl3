-- Migration 0085: headline fluency rewrites (Shahram, 2026-12-14:
-- «تیتر اغلب خبرها خصوصاً اخبار بین‌الملل که ترجمه است درست نیست و آن
-- روانی و شیوایی را ندارد» + «علامت سؤال انتهای تیتر در خیلی از اخبار
-- بی‌معناست»). Declarative by default; «؟» only for a genuine open
-- question. Slugs/URLs unchanged.

UPDATE articles SET title = 'تخفیف ۸۰درصدی عوارض هتل‌سازی در تهران؛ فرصتی برای رونق گردشگری و اشتغال', seo_title = 'تخفیف ۸۰درصدی عوارض هتل‌سازی در تهران و رونق گردشگری', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'tehran-hotel-incentives-legal-basis-verified';
UPDATE articles SET title = 'مسافران در فرودگاه‌ها سرگردان‌اند؛ پاسخ تأخیر پروازها با کیست؟', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'draft-10364a88-96e7-4a1b-8f1c-de47a959d634';
UPDATE articles SET title = 'آمریکا اجرای آرای داوری مرتبط با تحریم را ممنوع می‌کند', seo_title = 'ممنوعیت اجرای آرای داوری تحریم در آمریکا؛ تکلیف رأی‌های ایرانی چیست؟', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'us-bill-bar-enforcement-sanctions-arbitral-awards';
UPDATE articles SET title = 'داور در پرونده فساد چه زمانی باید خودش وارد تحقیق شود؟', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'icc-corruption-inquiry-arbitration-roadmap';
UPDATE articles SET title = 'هوش مصنوعی، نگرانی نخست وکلای جهان در سال ۲۰۲۶', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'iba-legal-agenda-2026-ai-top-priority-lawyers';
UPDATE articles SET title = 'اموال عمومی خارج از کشور را دولت چگونه پس می‌گیرد؟', seo_title = 'اموال عمومی خارج از کشور چگونه پس گرفته می‌شود؟ گزارش ۳۹ کشور', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'iba-asset-recovery-report-39-jurisdictions';
UPDATE articles SET title = 'فناوری، راه تازه مهار زمین‌خواری در کشور', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'draft-7906e25e-bafc-4fbe-8265-ad11b1c79b28';
UPDATE articles SET title = 'لغو کنسرت‌های مجوزدار؛ دولت خواستار احترام به مجوزها شد', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'draft-1a8456ca-8459-415f-96ea-a96e5c1ed575';
UPDATE articles SET title = 'تعرفه اینترنت بالا رفت؛ کیفیت ارتباطات کی بهتر می‌شود؟', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'draft-66592249-73d0-485a-bbdb-39b337164192';
UPDATE articles SET title = 'والدین مانع مدرسه رفتن فرزند شوند، قانون چه می‌گوید؟', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'compulsory-education-bill-parents-prevent-schooling';
UPDATE articles SET title = 'استیضاح وزیر کار رأی نیاورد؛ میدری با ۱۴۴ رأی مخالف ماند', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'meydari-impeachment-fails-majlis-vote';
UPDATE articles SET title = 'مهلت رفع تعهد ارزی صادرکنندگان؛ تصمیم نهایی با بانک مرکزی است', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'exporters-currency-commitment-deadline-extension-snsc';
UPDATE articles SET title = 'محرمانگی وکیل و موکل در داوری بین‌المللی؛ قاعده‌ای واحد در راه است', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'iba-privilege-attorney-secrecy-arbitration-guidelines';
UPDATE articles SET title = 'در داوری سرمایه‌گذاری، منافع عمومی هم صدایی پیدا می‌کند', updated_at = '2026-12-14T08:35:00Z' WHERE slug = 'iba-third-party-participation-investment-arbitration-report';

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES
  ('rewrite-0085-headlines-20261214-01', NULL, 'article_rewritten', 'article', 'headlines-20261214', '{"migration": "0085", "reason": "headline fluency + decorative question mark removal, Shahram 2026-12-14"}');
