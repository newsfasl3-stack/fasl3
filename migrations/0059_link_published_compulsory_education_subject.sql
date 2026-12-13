-- Migration 0059: the compulsory-education article (0056) was published
-- without a story_idea link, so its radar subject stayed selectable in
-- the subject bank. Link it to the matching story idea and mark the
-- subject published. Narrow and idempotent: no-ops when already linked
-- or when no matching story idea exists.

UPDATE articles
SET story_idea_id = (
  SELECT si.id FROM story_ideas si
  WHERE si.title LIKE '%ممانعت والدین از تحصیل%'
  ORDER BY si.created_at DESC
  LIMIT 1
)
WHERE id = 'compulsory-edu-20261213-01'
  AND story_idea_id IS NULL
  AND EXISTS (
    SELECT 1 FROM story_ideas si
    WHERE si.title LIKE '%ممانعت والدین از تحصیل%'
  );

UPDATE story_ideas
SET status = 'published',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id = (SELECT story_idea_id FROM articles WHERE id = 'compulsory-edu-20261213-01')
  AND status NOT IN ('published','archived');

UPDATE editorial_review_queue
SET status = 'published',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE radar_item_id IN (
    SELECT i.id FROM radar_items i
    WHERE i.story_idea_id = (SELECT story_idea_id FROM articles WHERE id = 'compulsory-edu-20261213-01')
  )
  AND status NOT IN ('published','rejected','blocked');
