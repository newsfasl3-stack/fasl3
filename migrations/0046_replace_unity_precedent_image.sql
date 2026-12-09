-- Migration 0046: replace the unity-precedent article's cover image.
-- The previous image (Justice statue, 1576x2237, aspect 0.70) is a tall portrait photo;
-- in the site's wide cover frames (16:9 story cards, ~1.63 article cover) object-fit: cover
-- cut the statue off. The replacement is a landscape photo of the Tehran courthouse
-- (4272x2848, aspect 1.50, public domain), visually verified: courthouse facade, no people.

UPDATE articles
SET image_url = 'https://upload.wikimedia.org/wikipedia/commons/0/0b/Tehran_Courthouse.JPG',
    image_alt = 'نمای ساختمان دادگستری تهران',
    image_credit = 'مانفی، مالکیت عمومی (Public domain)',
    image_license = 'Public domain',
    image_source_url = 'https://commons.wikimedia.org/wiki/File:Tehran_Courthouse.JPG',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id = 'brief-20261209-01';

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
VALUES ('correct-0046-brief-20261209-01', NULL, 'article_image_replaced', 'article', 'brief-20261209-01',
  '{"migration":"0046","note":"Portrait Justice statue replaced with landscape Tehran courthouse photo (public domain) to fit the site cover frame"}');
