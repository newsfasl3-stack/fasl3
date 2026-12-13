-- دستور شهرام (۲۳ آذر ۱۴۰۵): «یک گزینه رد سوژه هم بگذار. این خبرها
-- مربوط به قبل است» — موارد «منتظر تأیید انتشار» از ۱۷ آذر در فهرست
-- مانده بودند، چون انقضای ۴۸ ساعته (مهاجرت ۰۰۶۰) فقط پرونده سوژه
-- approved/assigned را می‌دید، نه خبر آماده و گردش/صف منتظر تأیید
-- نهایی را. این مهاجرت پاک‌سازی یک‌باره همان شکاف است و نگهبان
-- زمان‌بندی‌شده (src/workflow-watchdog.js) قاعده را از این پس اجرا
-- می‌کند. خبر منتشرشده هرگز حذف نمی‌شود و مورد در ویرایش/تولید تازه
-- فعال (به‌روزرسانی ۳۰ دقیقه اخیر) دست نمی‌خورد.

-- سند حسابرسی برای هر خبر منتظر تأیید کهنه پیش از بایگانی.
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT 'awaiting-expired-20261214-' || a.id, NULL,
       'awaiting_approval_expired', 'article', a.id,
       json_object('title', a.title, 'previous_status', a.status,
                   'rule', 'awaiting-approval source older than 48 hours')
FROM articles a
WHERE a.status NOT IN ('published', 'corrected', 'archived')
  AND (a.status = 'approved'
       OR EXISTS (SELECT 1 FROM publication_workflows w
                  WHERE w.article_id = a.id
                    AND w.status IN ('waiting_user', 'waiting_manager', 'ready_to_publish'))
       OR EXISTS (SELECT 1 FROM editorial_review_queue q
                  WHERE q.article_id = a.id
                    AND q.status IN ('manager_review', 'awaiting_fact_check', 'approved')))
  AND COALESCE(
        (SELECT MIN(COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at))
         FROM radar_items ri
         WHERE ri.story_idea_id = a.story_idea_id
            OR ri.id IN (SELECT radar_item_id FROM publication_workflows WHERE article_id = a.id)
            OR ri.id IN (SELECT radar_item_id FROM editorial_review_queue WHERE article_id = a.id)),
        a.created_at)
      < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours')
  AND a.updated_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes')
  AND NOT EXISTS (SELECT 1 FROM publication_workflows w2
                  WHERE w2.article_id = a.id AND w2.status = 'in_progress'
                    AND w2.updated_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes'));

-- صف بازبینی موارد کهنه (با خبر یا بدون خبر): ردشده با علت انقضا.
UPDATE editorial_review_queue
SET status = 'rejected',
    reason = 'مطلب منتظر تأیید انتشار بیش از ۴۸ ساعت از انتشار منبع گذشته و منقضی شد.',
    decision_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
    decision_note = 'مطلب منتظر تأیید انتشار بیش از ۴۸ ساعت از انتشار منبع گذشته و منقضی شد.',
    dept_editor_approved_by = NULL, dept_editor_approved_at = NULL,
    dept_editor_approval_note = NULL,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE status IN ('manager_review', 'awaiting_fact_check', 'approved', 'blocked')
  AND (
    article_id IN (
      SELECT a.id FROM articles a
      WHERE a.status NOT IN ('published', 'corrected', 'archived')
        AND (a.status = 'approved'
             OR EXISTS (SELECT 1 FROM publication_workflows w
                        WHERE w.article_id = a.id
                          AND w.status IN ('waiting_user', 'waiting_manager', 'ready_to_publish'))
             OR EXISTS (SELECT 1 FROM editorial_review_queue q2
                        WHERE q2.article_id = a.id
                          AND q2.status IN ('manager_review', 'awaiting_fact_check', 'approved')))
        AND COALESCE(
              (SELECT MIN(COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at))
               FROM radar_items ri
               WHERE ri.story_idea_id = a.story_idea_id
                  OR ri.id IN (SELECT radar_item_id FROM publication_workflows WHERE article_id = a.id)
                  OR ri.id IN (SELECT radar_item_id FROM editorial_review_queue WHERE article_id = a.id)),
              a.created_at)
            < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours')
        AND a.updated_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes')
        AND NOT EXISTS (SELECT 1 FROM publication_workflows w2
                        WHERE w2.article_id = a.id AND w2.status = 'in_progress'
                          AND w2.updated_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes')))
    OR (article_id IS NULL
        AND status IN ('manager_review', 'awaiting_fact_check', 'approved')
        AND COALESCE(
              (SELECT COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at)
               FROM radar_items ri WHERE ri.id = editorial_review_queue.radar_item_id),
              created_at)
            < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours')
        AND updated_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes'))
  );

-- گردش‌های موارد کهنه: لغوشده با علت انقضا.
UPDATE publication_workflows
SET status = 'cancelled',
    current_step = 'منقضی‌شده در فهرست منتظر تأیید انتشار',
    input_json = json_set(COALESCE(input_json, '{}'),
      '$.stop_reason', 'مطلب منتظر تأیید انتشار بیش از ۴۸ ساعت از انتشار منبع گذشته و منقضی شد.',
      '$.stop_code', 'STALE_AWAITING_EXPIRED'),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE status NOT IN ('completed', 'cancelled')
  AND (
    article_id IN (
      SELECT a.id FROM articles a
      WHERE a.status NOT IN ('published', 'corrected', 'archived')
        AND (a.status = 'approved'
             OR EXISTS (SELECT 1 FROM publication_workflows w
                        WHERE w.article_id = a.id
                          AND w.status IN ('waiting_user', 'waiting_manager', 'ready_to_publish'))
             OR EXISTS (SELECT 1 FROM editorial_review_queue q
                        WHERE q.article_id = a.id
                          AND q.status IN ('manager_review', 'awaiting_fact_check', 'approved')))
        AND COALESCE(
              (SELECT MIN(COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at))
               FROM radar_items ri
               WHERE ri.story_idea_id = a.story_idea_id
                  OR ri.id IN (SELECT radar_item_id FROM publication_workflows WHERE article_id = a.id)
                  OR ri.id IN (SELECT radar_item_id FROM editorial_review_queue WHERE article_id = a.id)),
              a.created_at)
            < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours')
        AND a.updated_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes')
        AND NOT EXISTS (SELECT 1 FROM publication_workflows w2
                        WHERE w2.article_id = a.id AND w2.status = 'in_progress'
                          AND w2.updated_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes')))
    OR (article_id IS NULL
        AND status IN ('waiting_user', 'waiting_manager', 'ready_to_publish')
        AND COALESCE(
              (SELECT COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at)
               FROM radar_items ri WHERE ri.id = publication_workflows.radar_item_id),
              json_extract(input_json, '$.waiting_since'),
              updated_at)
            < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours'))
  );

-- قلم‌های رادار و پرونده سوژه موارد کهنه کنار می‌روند.
UPDATE radar_items
SET status = 'dismissed'
WHERE status IN ('new', 'reviewing', 'promoted')
  AND story_idea_id IN (
    SELECT a.story_idea_id FROM articles a
    WHERE a.story_idea_id IS NOT NULL
      AND a.status NOT IN ('published', 'corrected', 'archived')
      AND (a.status = 'approved'
           OR EXISTS (SELECT 1 FROM publication_workflows w
                      WHERE w.article_id = a.id
                        AND w.status IN ('waiting_user', 'waiting_manager', 'ready_to_publish'))
           OR EXISTS (SELECT 1 FROM editorial_review_queue q
                      WHERE q.article_id = a.id
                        AND q.status IN ('manager_review', 'awaiting_fact_check', 'approved')))
      AND COALESCE(
            (SELECT MIN(COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at))
             FROM radar_items ri
             WHERE ri.story_idea_id = a.story_idea_id
                OR ri.id IN (SELECT radar_item_id FROM publication_workflows WHERE article_id = a.id)
                OR ri.id IN (SELECT radar_item_id FROM editorial_review_queue WHERE article_id = a.id)),
            a.created_at)
          < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours')
      AND a.updated_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes')
      AND NOT EXISTS (SELECT 1 FROM publication_workflows w2
                      WHERE w2.article_id = a.id AND w2.status = 'in_progress'
                        AND w2.updated_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes')));

UPDATE story_ideas
SET status = 'archived',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE status NOT IN ('published', 'archived', 'rejected')
  AND id IN (
    SELECT a.story_idea_id FROM articles a
    WHERE a.story_idea_id IS NOT NULL
      AND a.status NOT IN ('published', 'corrected', 'archived')
      AND (a.status = 'approved'
           OR EXISTS (SELECT 1 FROM publication_workflows w
                      WHERE w.article_id = a.id
                        AND w.status IN ('waiting_user', 'waiting_manager', 'ready_to_publish'))
           OR EXISTS (SELECT 1 FROM editorial_review_queue q
                      WHERE q.article_id = a.id
                        AND q.status IN ('manager_review', 'awaiting_fact_check', 'approved')))
      AND COALESCE(
            (SELECT MIN(COALESCE(NULLIF(ri.published_at, ''), ri.discovered_at))
             FROM radar_items ri
             WHERE ri.story_idea_id = a.story_idea_id
                OR ri.id IN (SELECT radar_item_id FROM publication_workflows WHERE article_id = a.id)
                OR ri.id IN (SELECT radar_item_id FROM editorial_review_queue WHERE article_id = a.id)),
            a.created_at)
          < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-48 hours')
      AND a.updated_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes')
      AND NOT EXISTS (SELECT 1 FROM publication_workflows w2
                      WHERE w2.article_id = a.id AND w2.status = 'in_progress'
                        AND w2.updated_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 minutes')));

-- خود خبر منتظر کهنه بایگانی می‌شود (حذف فیزیکی نیست؛ منتشرشده دست نمی‌خورد).
UPDATE articles
SET status = 'archived',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE status NOT IN ('published', 'corrected', 'archived')
  AND id IN (SELECT entity_id FROM audit_logs
             WHERE id LIKE 'awaiting-expired-20261214-%'
               AND action = 'awaiting_approval_expired');
