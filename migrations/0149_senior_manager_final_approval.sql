-- دستور شهرام (۲۷ آذر ۱۴۰۵): فعلاً خبر دیگران فقط با تأیید نهایی
-- مدیر ارشد سایت منتشر می‌شود. خبرهای منتشرنشده دیگران که منتظر
-- تأیید انتشارند به صف مدیر ارشد می‌روند؛ دسته ممنوعه دست نمی‌خورد.
UPDATE editorial_review_queue
SET classification='manager_review',
    status='manager_review',
    reason='در انتظار تأیید نهایی مدیر ارشد سایت؛ خبر دیگران فعلاً فقط با تأیید مدیر ارشد منتشر می‌شود.',
    decision_by=NULL, decision_at=NULL, decision_note=NULL,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE status IN ('awaiting_fact_check','approved')
  AND article_id IN (
    SELECT a.id FROM articles a
    WHERE a.status NOT IN ('published','corrected','archived')
      AND a.author_id IS NOT NULL
      AND a.author_id NOT IN (
        SELECT ur.user_id FROM user_roles ur JOIN roles r ON r.id=ur.role_id
        WHERE r.code IN ('admin','development_manager')
      )
  );

UPDATE publication_workflows
SET status='waiting_manager',
    current_step='در انتظار تأیید نهایی مدیر ارشد',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE status='waiting_user'
  AND article_id IN (
    SELECT article_id FROM editorial_review_queue
    WHERE status='manager_review'
      AND reason LIKE 'در انتظار تأیید نهایی مدیر ارشد%'
  );
