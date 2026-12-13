-- دستور شهرام (۲۲ آذر ۱۴۰۵): سوژه‌های تأییدشده قبلی بررسی شوند و
-- اگر ۴۸ ساعت از انتشار منبع آن‌ها گذشته حذف شوند؛ تولید و انتشار
-- خبر نباید معطل یا در انتظار بماند.
-- این مهاجرت پاک‌سازی یک‌باره است و نگهبان زمان‌بندی‌شده
-- (src/workflow-watchdog.js) همان قاعده را از این پس اجرا می‌کند.
-- خبر منتشرشده هرگز حذف نمی‌شود و تولید تازه فعال دست نمی‌خورد.

-- سند حسابرسی برای هر سوژه تأییدشده کهنه پیش از بایگانی.
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT 'stale-approved-20261213-' || si.id, NULL,
       'stale_approved_subject_expired', 'story_idea', si.id,
       json_object('title', si.title, 'previous_status', si.status,
                   'rule', 'approved subject source older than 48 hours')
FROM story_ideas si
WHERE si.status IN ('approved', 'assigned')
  AND COALESCE(
        (SELECT MIN(COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at))
         FROM radar_items ri WHERE ri.story_idea_id = si.id),
        si.created_at
      ) < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours')
  AND NOT EXISTS (
        SELECT 1 FROM articles a
        WHERE a.story_idea_id = si.id
          AND a.status IN ('published', 'corrected', 'archived'))
  AND NOT EXISTS (
        SELECT 1 FROM publication_workflows w
        WHERE w.story_idea_id = si.id
          AND w.status = 'in_progress'
          AND w.updated_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes'));

-- صف بازبینی همان سوژه‌ها: ردشده با علت انقضا.
UPDATE editorial_review_queue
SET status = 'rejected',
    reason = 'سوژه تأییدشده بیش از ۴۸ ساعت از انتشار منبع گذشته و منقضی شد.',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE status IN ('awaiting_fact_check', 'manager_review', 'approved')
  AND (
    radar_item_id IN (
      SELECT ri.id FROM radar_items ri
      JOIN story_ideas si ON si.id = ri.story_idea_id
      WHERE si.status IN ('approved', 'assigned')
        AND COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at)
            < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours')
        AND NOT EXISTS (
              SELECT 1 FROM articles a
              WHERE a.story_idea_id = si.id
                AND a.status IN ('published', 'corrected', 'archived')))
    OR article_id IN (
      SELECT a.id FROM articles a
      JOIN story_ideas si ON si.id = a.story_idea_id
      WHERE si.status IN ('approved', 'assigned')
        AND a.status NOT IN ('published', 'corrected', 'archived')
        AND COALESCE(
              (SELECT MIN(COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at))
               FROM radar_items ri WHERE ri.story_idea_id = si.id),
              si.created_at)
            < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours')
        AND NOT EXISTS (
              SELECT 1 FROM articles p
              WHERE p.story_idea_id = si.id
                AND p.status IN ('published', 'corrected', 'archived')))
  );

-- گردش‌های همان سوژه‌ها: لغوشده با علت انقضا (تولید تازه فعال معاف).
UPDATE publication_workflows
SET status = 'cancelled',
    input_json = json_set(COALESCE(input_json, '{}'),
      '$.stop_reason', 'سوژه تأییدشده بیش از ۴۸ ساعت از انتشار منبع گذشته و از صف تولید حذف شد.',
      '$.stop_code', 'STALE_APPROVED_EXPIRED'),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE status NOT IN ('completed', 'cancelled')
  AND NOT (status = 'in_progress'
           AND updated_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes'))
  AND story_idea_id IN (
    SELECT si.id FROM story_ideas si
    WHERE si.status IN ('approved', 'assigned')
      AND COALESCE(
            (SELECT MIN(COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at))
             FROM radar_items ri WHERE ri.story_idea_id = si.id),
            si.created_at)
          < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours')
      AND NOT EXISTS (
            SELECT 1 FROM articles a
            WHERE a.story_idea_id = si.id
              AND a.status IN ('published', 'corrected', 'archived')));

-- قلم‌های رادار همان سوژه‌ها از بانک کنار می‌روند.
UPDATE radar_items
SET status = 'dismissed'
WHERE status IN ('new', 'reviewing', 'promoted')
  AND story_idea_id IN (
    SELECT si.id FROM story_ideas si
    WHERE si.status IN ('approved', 'assigned')
      AND COALESCE(
            (SELECT MIN(COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at))
             FROM radar_items ri WHERE ri.story_idea_id = si.id),
            si.created_at)
          < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours')
      AND NOT EXISTS (
            SELECT 1 FROM articles a
            WHERE a.story_idea_id = si.id
              AND a.status IN ('published', 'corrected', 'archived'))
      AND NOT EXISTS (
            SELECT 1 FROM publication_workflows w
            WHERE w.story_idea_id = si.id
              AND w.status = 'in_progress'
              AND w.updated_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes')));

-- خود پرونده سوژه بایگانی می‌شود (حذف فیزیکی نیست).
UPDATE story_ideas
SET status = 'archived',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE status IN ('approved', 'assigned')
  AND COALESCE(
        (SELECT MIN(COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at))
         FROM radar_items ri WHERE ri.story_idea_id = story_ideas.id),
        created_at)
      < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours')
  AND NOT EXISTS (
        SELECT 1 FROM articles a
        WHERE a.story_idea_id = story_ideas.id
          AND a.status IN ('published', 'corrected', 'archived'))
  AND NOT EXISTS (
        SELECT 1 FROM publication_workflows w
        WHERE w.story_idea_id = story_ideas.id
          AND w.status = 'in_progress'
          AND w.updated_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes'));

-- گردش‌های انتخاب‌شده بدون پرونده سوژه با منبع کهنه هم لغو می‌شوند.
UPDATE publication_workflows
SET status = 'cancelled',
    input_json = json_set(COALESCE(input_json, '{}'),
      '$.stop_reason', 'سوژه تأییدشده بیش از ۴۸ ساعت از انتشار منبع گذشته و از صف تولید حذف شد.',
      '$.stop_code', 'STALE_APPROVED_EXPIRED'),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE status IN ('selected', 'waiting_user', 'waiting_manager', 'image_blocked', 'failed', 'blocked')
  AND radar_item_id IN (
    SELECT ri.id FROM radar_items ri
    WHERE COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at)
          < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours'))
  AND NOT EXISTS (
        SELECT 1 FROM articles a
        WHERE a.id = publication_workflows.article_id
          AND a.status IN ('published', 'corrected', 'archived'));
