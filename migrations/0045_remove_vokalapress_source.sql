-- Migration 0045: remove Vokalapress as the direct source of the unity-precedent article.
-- The Vokalapress piece is a direct report of the Supreme Court General Board session
-- reproducing the official case report (گزارش پرونده وحدت رویه قضایی شماره ۴/۱۴۰۵);
-- no Mizan or other agency version exists and the official ruling text is not published yet.
-- So the article is re-attributed to the official case report itself, and the Vokalapress
-- source link is removed. Data-only: one UPDATE and two DELETEs on the brief article.

-- 1. Re-attribute the lead to the official case report instead of Vokalapress.
UPDATE articles
SET lead = REPLACE(lead,
  'به گزارش وکلاپرس، موضوع پرونده وحدت رویه شماره ۴/۱۴۰۵ این بود که',
  'بر اساس گزارش پرونده وحدت رویه قضایی شماره ۴/۱۴۰۵، موضوع این بود که'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id = 'brief-20261209-01';

-- 2. Remove the Vokalapress source link from the article.
DELETE FROM article_sources
WHERE article_id = 'brief-20261209-01' AND source_id = 'src-brief-vokalapress';

-- 3. Remove the Vokalapress source row (it was created only for this article).
DELETE FROM sources WHERE id = 'src-brief-vokalapress';

-- 4. Audit row for the correction.
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
VALUES ('correct-0045-brief-20261209-01', NULL, 'article_source_corrected', 'article', 'brief-20261209-01',
  '{"migration":"0045","note":"Vokalapress removed as direct source; re-attributed to the official case report 4/1405"}');
