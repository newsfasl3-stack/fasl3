-- دستور شهرام (۸ دی ۱۴۰۵): Groq رایگان (groq.com) پشتیبان دوم مسیر
-- خودکار است: Gemini 3.6، سپس Groq، سپس Workers AI. ستون grok_enabled
-- مهاجرت ۰۲۶۹ مربوط به Grok پولی xAI بود و دیگر خوانده نمی‌شود.
ALTER TABLE ai_provider_settings ADD COLUMN groq_enabled INTEGER NOT NULL DEFAULT 1 CHECK (groq_enabled IN (0,1));
