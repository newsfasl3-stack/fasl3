-- 15 December 2026 was a Tuesday (سه‌شنبه ۲۴ آذر ۱۴۰۵), not Monday.
UPDATE articles
SET lead = REPLACE(lead, 'روز دوشنبه ۱۵ دسامبر ۲۰۲۶', 'روز سه‌شنبه ۲۴ آذر ۱۴۰۵ (۱۵ دسامبر ۲۰۲۶)'),
    updated_at = '2026-12-16T08:50:00Z'
WHERE slug = 'iba-lawyers-ai-liability';
