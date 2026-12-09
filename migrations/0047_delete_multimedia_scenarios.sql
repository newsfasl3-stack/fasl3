-- Migration 0047: delete the four published multimedia scenario items.
-- Per Shahram (2026-12-09): the multimedia section is for real video / infographic /
-- audio content. These four published items are only scripts/scenarios for media that
-- was never produced, and a scenario is not news:
--   restored-multimedia-04  "سناریوی گزارش تصویری: مسیر رسیدگی به شکایت مصرف‌کننده از ثبت تا پاسخ"
--   restored-multimedia-05  "متن موشن‌گرافیک: اصل ۲۹ قانون اساسی و حق برخورداری از تأمین اجتماعی"
--   restored-multimedia-07  "سناریوی پویانمایی: پیش از معامله چگونه اطلاعات چک صیادی را کنترل کنیم؟"
--   restored-multimedia-10  "متن پادکست تطبیقی: آزادی بیان رسانه‌ای در رویه دادگاه اروپایی حقوق بشر"
-- Data-only deletion. Dependents cascade on article delete (article_sources,
-- article_versions, article_claims and their claim_evidence, article_views,
-- article_images, featured_articles, article_telegram_deliveries). The review-queue
-- rows are deleted explicitly because their article FK is SET NULL, not CASCADE.
-- The eight source rows below were created only for these four articles (each is
-- linked to no other article) and are removed with them; article_sources rows are
-- removed first so the source delete never meets the RESTRICT on source_id.
-- Audit rows are kept as history; one deletion audit row is added per article.

-- 1. Remove the source links of the four scenario articles.
DELETE FROM article_sources
WHERE article_id IN ('restored-multimedia-04','restored-multimedia-05','restored-multimedia-07','restored-multimedia-10');

-- 2. Remove any review-queue rows for the four scenario articles.
DELETE FROM editorial_review_queue
WHERE article_id IN ('restored-multimedia-04','restored-multimedia-05','restored-multimedia-07','restored-multimedia-10');

-- 3. Delete the four published scenario articles (dependents cascade).
DELETE FROM articles
WHERE id IN ('restored-multimedia-04','restored-multimedia-05','restored-multimedia-07','restored-multimedia-10')
  AND status = 'published';

-- 4. Remove the eight sources that existed only for these four articles.
DELETE FROM sources
WHERE id IN ('restored-src-multimedia-04-01','restored-src-multimedia-04-02',
  'restored-src-multimedia-05-01','restored-src-multimedia-05-02',
  'restored-src-multimedia-07-01','restored-src-multimedia-07-02',
  'restored-src-multimedia-10-01','restored-src-multimedia-10-02');

-- 5. Audit rows for the deletion, one per article.
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
VALUES ('delete-0047-restored-multimedia-04', NULL, 'article_deleted', 'article', 'restored-multimedia-04',
  '{"migration":"0047","note":"Published multimedia scenario deleted per Shahram: a scenario is not news; multimedia section is for real video/infographic/audio"}'),
('delete-0047-restored-multimedia-05', NULL, 'article_deleted', 'article', 'restored-multimedia-05',
  '{"migration":"0047","note":"Published multimedia scenario deleted per Shahram: a scenario is not news; multimedia section is for real video/infographic/audio"}'),
('delete-0047-restored-multimedia-07', NULL, 'article_deleted', 'article', 'restored-multimedia-07',
  '{"migration":"0047","note":"Published multimedia scenario deleted per Shahram: a scenario is not news; multimedia section is for real video/infographic/audio"}'),
('delete-0047-restored-multimedia-10', NULL, 'article_deleted', 'article', 'restored-multimedia-10',
  '{"migration":"0047","note":"Published multimedia scenario deleted per Shahram: a scenario is not news; multimedia section is for real video/infographic/audio"}');
