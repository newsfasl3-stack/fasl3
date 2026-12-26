-- دستور شهرام (۲۶ دسامبر ۲۰۲۶): «با تایید دبیر یا مدیر سامانه هر خبری
-- قابل انتشار است». دسته پیش‌تر ممنوعه (بازداشت، دستگیری، حبس اشخاص،
-- توقیف اشخاص و امنیت داخلی) دیگر blocked مطلق نیست؛ ردیف‌های قدیمی
-- مسدود به صف تأیید دبیر یا مدیر سامانه (manager_review) منتقل می‌شوند.
-- هیچ خبری منتشر نمی‌شود و تأیید قبلی ساخته نمی‌شود؛ انتشار همچنان فقط
-- با تأیید ثبت‌شده دبیر/مدیر سامانه و دستور انسانی ممکن است.
UPDATE editorial_review_queue
SET classification='manager_review',
    status='manager_review',
    reason='موضوع در دسته پیش‌تر ممنوعه بازداشت، دستگیری، حبس اشخاص، توقیف اشخاص یا امنیت داخلی قرار دارد؛ انتشار آن فقط با تأیید ثبت‌شده دبیر (سردبیر یا دبیر دپارتمان همین خبر) یا مدیر سامانه ممکن است و انتشار خودکار آن هرگز مجاز نیست.',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE classification='blocked' OR status='blocked';

UPDATE publication_workflows
SET status='waiting_manager',
    current_step='در انتظار تأیید دبیر یا مدیر سامانه',
    input_json=json_set(COALESCE(input_json,'{}'),
      '$.stop_reason','موضوع در دسته پیش‌تر ممنوعه قرار دارد؛ انتشار آن فقط با تأیید ثبت‌شده دبیر یا مدیر سامانه و دستور انسانی ممکن است.',
      '$.stop_code','FORMER_BANNED_APPROVAL_REQUIRED',
      '$.waiting_for','تأیید دبیر یا مدیر سامانه',
      '$.auto_publish',json('false')),
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE status='blocked'
  AND json_valid(COALESCE(input_json,'{}'))
  AND json_extract(input_json,'$.stop_code')='EDITORIAL_POLICY_BLOCKED';

UPDATE smart_publication_items
SET classification='manager_review',
    status='manager_review',
    decision_reason='موضوع در دسته پیش‌تر ممنوعه قرار دارد؛ انتشار آن فقط با تأیید ثبت‌شده دبیر یا مدیر سامانه و دستور انسانی ممکن است و انتشار خودکار آن هرگز مجاز نیست.',
    processed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE (classification='blocked' OR status='blocked')
  AND (decision_reason LIKE '%دسته ممنوعه%'
       OR EXISTS (SELECT 1 FROM editorial_review_queue q
                  WHERE q.article_id=smart_publication_items.article_id
                    AND q.classification='manager_review'));
