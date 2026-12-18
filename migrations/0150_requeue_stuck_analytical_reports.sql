-- دو سوژه گزارش تحلیلی شهرام در تولید ماندند و به «منتظر تأیید انتشار» نرسیدند.
-- گردش‌های گزارش گیرکرده/ناموفق غیرسیاستی دوباره در صف بازیابی دقیقه‌ای قرار می‌گیرند.
UPDATE publication_workflows
SET status = CASE WHEN article_id IS NOT NULL THEN 'in_progress' ELSE 'selected' END,
    input_json = json_set(
      json_remove(COALESCE(input_json,'{}'),'$.stop_reason','$.stop_code','$.watchdog_flagged_at'),
      '$.stall_recovery_attempts', 0,
      '$.auto_resume_attempts', 0,
      '$.regenerate_status', CASE WHEN json_extract(input_json,'$.regenerate_status') IN ('queued','running','failed') THEN 'queued' ELSE json_extract(input_json,'$.regenerate_status') END,
      '$.regenerate_updated_at', strftime('%Y-%m-%dT%H:%M:%fZ','now','-3 minutes')
    ),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now','-3 minutes')
WHERE status IN ('selected','in_progress','failed','blocked','image_blocked')
  AND COALESCE(json_extract(input_json,'$.stop_code'),'') NOT IN ('EDITORIAL_POLICY_BLOCKED','FACT_CHECK_CONTRADICTED','FACT_CHECK_NO_CLAIMS')
  AND (
    json_extract(input_json,'$.production_format') = 'analytical_report'
    OR story_idea_id IN (SELECT id FROM story_ideas WHERE production_format='analytical_report')
    OR article_id IN (SELECT id FROM articles WHERE production_format='analytical_report' AND status NOT IN ('published','corrected','archived'))
  );
