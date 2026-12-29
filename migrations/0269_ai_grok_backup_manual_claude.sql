-- دستور شهرام (۸ دی ۱۴۰۵): مسیر خودکار Gemini 3.6، سپس Grok، سپس
-- Workers AI؛ Claude پولی فقط انتخاب دستی صریح همان مورد است.
ALTER TABLE ai_provider_settings ADD COLUMN grok_enabled INTEGER NOT NULL DEFAULT 1 CHECK (grok_enabled IN (0,1));
