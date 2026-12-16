-- قالب تولید سوژه (شهرام، ۲۵ آذر ۱۴۰۵): پیش از تولید، کاربر «خبر» یا
-- «گزارش تحلیلی» را انتخاب می‌کند؛ انتخاب روی سوژه و مطلب می‌نشیند تا
-- تدوین، تولید مجدد و بازبینی همان قالب را دنبال کنند. پیش‌فرض خبر است.
ALTER TABLE story_ideas ADD COLUMN production_format TEXT NOT NULL DEFAULT 'news';
ALTER TABLE articles ADD COLUMN production_format TEXT NOT NULL DEFAULT 'news';
ALTER TABLE articles ADD COLUMN kicker TEXT;
