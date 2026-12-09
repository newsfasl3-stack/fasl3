-- Additional manager trust metadata for smart-source verification.
ALTER TABLE smart_publication_sources ADD COLUMN is_trusted INTEGER NOT NULL DEFAULT 0 CHECK (is_trusted IN (0,1));
ALTER TABLE article_sources ADD COLUMN smart_source_id TEXT REFERENCES smart_publication_sources(id);
