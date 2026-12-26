-- اصلاحیه شهرام (۵ دی ۱۴۰۵): «خیر. فقط تایید سردبیر و مدیر سامانه و
-- کس دیگری این امکان را نداشته باشد». تأیید قبلی دبیر دپارتمان برای
-- دسته پیش‌تر ممنوعه معتبر نیست؛ اگر تأیید سردبیر یا مدیر سامانه ثبت
-- نشده باشد، آن تأیید پاک و مورد در صف تأیید سردبیر/مدیر سامانه می‌ماند.
-- هیچ خبری منتشر نمی‌شود.
UPDATE editorial_review_queue
SET dept_editor_approved_by=NULL,
    dept_editor_approved_at=NULL,
    dept_editor_approval_note=NULL,
    classification='manager_review',
    status='manager_review',
    reason='موضوع در دسته پیش‌تر ممنوعه بازداشت، دستگیری، حبس اشخاص، توقیف اشخاص یا امنیت داخلی قرار دارد؛ انتشار آن فقط با تأیید ثبت‌شده سردبیر یا مدیر سامانه ممکن است و کس دیگری این امکان را ندارد و انتشار خودکار آن هرگز مجاز نیست.',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE classification='manager_review'
  AND status='manager_review'
  AND reason LIKE '%دسته پیش‌تر ممنوعه%'
  AND chief_decision_by IS NULL
  AND site_manager_decision_by IS NULL
  AND dept_editor_approved_by IS NOT NULL;

UPDATE editorial_review_queue
SET reason='موضوع در دسته پیش‌تر ممنوعه بازداشت، دستگیری، حبس اشخاص، توقیف اشخاص یا امنیت داخلی قرار دارد؛ انتشار آن فقط با تأیید ثبت‌شده سردبیر یا مدیر سامانه ممکن است و کس دیگری این امکان را ندارد و انتشار خودکار آن هرگز مجاز نیست.',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE classification='manager_review'
  AND status='manager_review'
  AND reason LIKE '%دسته پیش‌تر ممنوعه%';

UPDATE publication_workflows
SET current_step='در انتظار تأیید سردبیر یا مدیر سامانه',
    input_json=json_set(COALESCE(input_json,'{}'),
      '$.stop_reason','موضوع در دسته پیش‌تر ممنوعه قرار دارد؛ انتشار آن فقط با تأیید ثبت‌شده سردبیر یا مدیر سامانه و دستور انسانی ممکن است و کس دیگری این امکان را ندارد.',
      '$.waiting_for','تأیید سردبیر یا مدیر سامانه',
      '$.auto_publish',json('false')),
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE status='waiting_manager'
  AND json_valid(COALESCE(input_json,'{}'))
  AND json_extract(input_json,'$.stop_code')='FORMER_BANNED_APPROVAL_REQUIRED';

UPDATE smart_publication_items
SET decision_reason='موضوع در دسته پیش‌تر ممنوعه قرار دارد؛ انتشار آن فقط با تأیید ثبت‌شده سردبیر یا مدیر سامانه و دستور انسانی ممکن است و کس دیگری این امکان را ندارد و انتشار خودکار آن هرگز مجاز نیست.',
    processed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE classification='manager_review'
  AND status='manager_review'
  AND decision_reason LIKE '%دسته پیش‌تر ممنوعه%';
