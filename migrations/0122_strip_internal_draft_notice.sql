-- یادداشت داخلی پیش‌نویس خودکار از همه مطالب (منتشرشده و پیش‌نویس) حذف می‌شود.
UPDATE articles SET body = replace(body, '<p>[پیش‌نویس تولیدشده خودکار؛ تا تکمیل راستی‌آزمایی و کنترل‌های انتشار عمومی نیست.]</p>', '')
WHERE body LIKE '%پیش‌نویس تولیدشده خودکار%';
UPDATE articles SET body = replace(body, '[پیش‌نویس تولیدشده خودکار؛ تا تکمیل راستی‌آزمایی و کنترل‌های انتشار عمومی نیست.]', '')
WHERE body LIKE '%پیش‌نویس تولیدشده خودکار%';
UPDATE articles SET body = ltrim(body) WHERE body LIKE ' %' OR body LIKE char(10) || '%';
