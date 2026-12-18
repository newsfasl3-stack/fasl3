-- دستور شهرام (۲۷ آذر ۱۴۰۵): تأیید دوگانه خبر حساس فعلاً برداشته شود.
-- صف‌های منتظر تأیید دوگانه به مسیر عادی تأیید تکی برمی‌گردند؛
-- دسته ممنوعه (blocked) دست‌نخورده و همچنان مسدود است.
UPDATE editorial_review_queue
SET classification='standard',
    status='awaiting_fact_check',
    dept_editor_approved_by=COALESCE(dept_editor_approved_by, chief_decision_by, site_manager_decision_by, decision_by),
    dept_editor_approved_at=COALESCE(dept_editor_approved_at, chief_decision_at, site_manager_decision_at, decision_at),
    reason='تأیید دوگانه موقتاً برداشته شد؛ تأیید یک دبیر، سردبیر یا مدیر برای انتشار کافی است.',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE classification='manager_review' AND status='manager_review';

UPDATE publication_workflows
SET status='waiting_user',
    current_step='در انتظار تأیید نهایی',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE status='waiting_manager';

UPDATE smart_publication_items
SET status='awaiting_final_review',
    decision_reason='تأیید دوگانه موقتاً برداشته شد؛ در انتظار بازبینی نهایی کاربر.'
WHERE status='manager_review';
