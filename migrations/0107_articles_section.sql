-- بخش مقالات: همان زیرساخت خبر با نوع محتوا جدا؛ مقاله در فهرست خبرها،
-- اسلایدر و پربازدیدهای خبری نمی‌آید و صفحه عمومی خودش را دارد.
ALTER TABLE articles ADD COLUMN content_type TEXT NOT NULL DEFAULT 'news' CHECK (content_type IN ('news','article'));
ALTER TABLE articles ADD COLUMN author_name TEXT;
CREATE INDEX IF NOT EXISTS idx_articles_content_type_status ON articles(content_type,status,published_at);
