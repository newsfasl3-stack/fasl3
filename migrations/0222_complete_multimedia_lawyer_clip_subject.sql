-- سوژه دستی چندرسانه‌ای «پشت‌صحنه و واقعیت‌های شغل وکالت» (۲ دی ۱۴۰۵)
-- با متن صفر واژه گیر کرده بود و ویرایشگر باز نمی‌شد تا شهرام کلیپ را
-- بارگذاری کند. متن دعوت به دیدن کلیپ ساخته شد و پرونده آماده ویرایش و
-- بارگذاری ویدیو است؛ منتشر نشده است. بخش چندرسانه‌ای حداقل و سقف واژه ندارد.
UPDATE articles
SET title='پشت‌صحنه و واقعیت‌های شغل وکالت را در این کلیپ ببینید',
    lead='این کلیپ، واقعیت‌های کمتر دیده‌شده شغل وکالت را از نزدیک نشان می‌دهد؛ از ساعت‌های طولانی مطالعه پرونده تا گفت‌وگو با موکلانی که با نگرانی و امید به دفتر وکیل می‌آیند.',
    body='<p>وکالت فقط حضور در دادگاه و سخن گفتن در برابر قاضی نیست. بخش بزرگی از این شغل در سکوت دفتر می‌گذرد؛ میان پرونده‌هایی که باید خط به خط خوانده شوند، مهلت‌هایی که نباید از دست بروند و موکلانی که گاهی پیش از هر راه‌حل حقوقی، فقط نیاز دارند کسی حرفشان را با حوصله بشنود و مسیر پیش رو را روشن و بی‌ابهام برایشان شرح دهد.</p><p>در این کلیپ، همین پشت‌صحنه را از نزدیک ببینید. وکیل در هر پرونده هم‌زمان چند مسئولیت دارد: واقعیت را از میان گفته‌ها و اسناد پیدا کند، قانون درست را بر آن بنشاند، خطرها و فرصت‌های هر تصمیم را بسنجد و در تمام این مسیر، امانت‌دار اعتماد موکل بماند. همین پیوند میان دانش، دقت و مسئولیت انسانی است که وکالت را از یک عنوان شغلی ساده فراتر می‌برد.</p><p>واقعیت دیگر این حرفه، فشار پنهان آن است. نتیجه هر پرونده برای موکل می‌تواند سرنوشت‌ساز باشد و وکیل، حتی وقتی همه توان خود را به کار گرفته است، باید با محدودیت قانون، کمبود سند یا تصمیم مرجع رسیدگی هم روبه‌رو شود. دیدن این سوی ماجرا کمک می‌کند تصویر عمومی از وکالت، از چند صحنه پرهیجان دادگاه کامل‌تر و به زندگی واقعی این شغل نزدیک‌تر شود.</p><p>اگر می‌خواهید بدانید در دفتر یک وکیل، پیش و پس از جلسه دادگاه چه می‌گذرد و چرا اعتماد، صبر و دقت در این حرفه به اندازه دانش حقوقی اهمیت دارد، این کلیپ را ببینید و روایت پشت‌صحنه و واقعیت‌های شغل وکالت را از همین‌جا دنبال کنید.</p>',
    status='editing',
    seo_title='پشت‌صحنه و واقعیت‌های شغل وکالت را در این کلیپ ببینید',
    meta_description='این کلیپ، واقعیت‌های کمتر دیده‌شده شغل وکالت را از نزدیک نشان می‌دهد؛ از مطالعه پرونده و گفت‌وگو با موکل تا مسئولیت و فشار پنهان این حرفه.',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id='4a4a92e2-4717-4890-a438-9e591e0b2860'
AND status='draft'
AND COALESCE(TRIM(body),'')='';

INSERT INTO editorial_review_queue (id,article_id,classification,status,reason)
SELECT 'queue-0222-lawyer-clip','4a4a92e2-4717-4890-a438-9e591e0b2860','standard','awaiting_fact_check',
       'متن کلیپ ساخته شد و آماده ویرایش است؛ قدم بعدی بارگذاری کلیپ از بخش «ویدیو و فایل پیوست» و سپس انتشار با تأیید نهایی است.'
WHERE EXISTS (SELECT 1 FROM articles WHERE id='4a4a92e2-4717-4890-a438-9e591e0b2860' AND COALESCE(TRIM(body),'')<>'')
AND NOT EXISTS (SELECT 1 FROM editorial_review_queue WHERE article_id='4a4a92e2-4717-4890-a438-9e591e0b2860');

UPDATE editorial_review_queue
SET classification='standard',status='awaiting_fact_check',
    reason='متن کلیپ ساخته شد و آماده ویرایش است؛ قدم بعدی بارگذاری کلیپ از بخش «ویدیو و فایل پیوست» و سپس انتشار با تأیید نهایی است.',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE article_id='4a4a92e2-4717-4890-a438-9e591e0b2860';

INSERT INTO publication_workflows (id,mode,channel,status,current_step,progress,steps_json,actor_user_id,story_idea_id,article_id,input_json)
SELECT 'workflow-0222-lawyer-clip','automatic','site','waiting_user','متن کلیپ آماده ویرایش؛ در انتظار بارگذاری کلیپ',85,
       '[{"key":"1","label":"انتخاب سوژه","status":"completed"},{"key":"2","label":"بررسی منابع مکمل","status":"completed"},{"key":"3","label":"تدوین خبر","status":"completed"},{"key":"4","label":"کنترل تصویر","status":"completed"},{"key":"5","label":"راستی‌آزمایی ادعاها","status":"waiting_user"},{"key":"6","label":"بازبینی نهایی","status":"pending"},{"key":"7","label":"انتشار","status":"pending"}]',
       author_id,story_idea_id,id,
       '{"manual_subject_research":true,"auto_publish":false,"waiting_for":"بارگذاری کلیپ و انتشار","waiting_since":"2026-12-23T17:50:47.272Z"}'
FROM articles
WHERE id='4a4a92e2-4717-4890-a438-9e591e0b2860' AND COALESCE(TRIM(body),'')<>''
AND NOT EXISTS (SELECT 1 FROM publication_workflows WHERE article_id='4a4a92e2-4717-4890-a438-9e591e0b2860' AND status NOT IN ('completed','cancelled'));

UPDATE publication_workflows
SET status='waiting_user',current_step='متن کلیپ آماده ویرایش؛ در انتظار بارگذاری کلیپ',progress=85,
    input_json=json_set(json_remove(COALESCE(input_json,'{}'),'$.stop_reason','$.stop_code'),'$.waiting_for','بارگذاری کلیپ و انتشار'),
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE article_id='4a4a92e2-4717-4890-a438-9e591e0b2860'
AND status NOT IN ('completed','cancelled');

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES ('news-0222-1',NULL,'manual_subject_completed','article','4a4a92e2-4717-4890-a438-9e591e0b2860',
        '{"migration":"0222","change":"multimedia manual clip subject completed with fluent invitation text, ready to edit and upload video; not published; multimedia word limits removed"}');
