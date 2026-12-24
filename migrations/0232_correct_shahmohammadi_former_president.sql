-- اصلاح سمت دکتر محمد شاه‌محمدی به دستور شهرام، پنجشنبه ۳ دی ۱۴۰۵:
-- «دکتر شاه محمدی رئیس پیشین کانون مرکز بودند»؛ نشانی، تاریخ انتشار و عکس قفل‌شده ثابت
UPDATE articles
SET lead=replace(lead,'دکتر محمد شاه‌محمدی، رئیس کانون وکلای دادگستری مرکز','دکتر محمد شاه‌محمدی، رئیس پیشین کانون وکلای دادگستری مرکز'),
    body=replace(replace(body,'دکتر محمد شاه‌محمدی، رئیس کانون وکلای دادگستری مرکز','دکتر محمد شاه‌محمدی، رئیس پیشین کانون وکلای دادگستری مرکز'),'به گفته رئیس کانون وکلای دادگستری مرکز','به گفته رئیس پیشین کانون وکلای دادگستری مرکز'),
    meta_description=replace(meta_description,'دکتر محمد شاه‌محمدی، رئیس کانون وکلای دادگستری مرکز','دکتر محمد شاه‌محمدی، رئیس پیشین کانون وکلای دادگستری مرکز'),
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE title='وکلای دادگستری با معاضدت و مشاوره رایگان از حق مردم پاسداری می‌کنند'
AND status='published';

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
SELECT 'news-0232-shahmohammadi-1',NULL,'article_corrected','article',id,'{"migration":"0232","ordered_by":"Shahram","note":"Mohammad Shahmohammadi corrected to former president of Central Bar; slug, published_at and locked photo fixed"}'
FROM articles
WHERE title='وکلای دادگستری با معاضدت و مشاوره رایگان از حق مردم پاسداری می‌کنند';
