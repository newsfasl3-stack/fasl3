-- Move legacy sensitive-news hard blocks into the mandatory manager decision queue.
-- These items remain unpublished until an authorized manager or chief editor decides.
UPDATE editorial_review_queue
SET classification='manager_review',
    status='manager_review',
    reason='این مورد از گروه اخبار امنیتی، بازداشت، حبس، شورش، اعتراض یا موارد مشابه است؛ طبق سیاست تحریریه باید با تصمیم مدیر یا سردبیر بررسی شود.',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE classification='blocked' OR status='blocked';
