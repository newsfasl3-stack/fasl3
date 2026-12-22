-- جنسیت متقاضی همکاری و وضعیت ایمیل رسید (۱ دی ۱۴۰۵)
ALTER TABLE cooperation_requests ADD COLUMN gender TEXT;
ALTER TABLE cooperation_requests ADD COLUMN receipt_email_status TEXT NOT NULL DEFAULT 'pending';
