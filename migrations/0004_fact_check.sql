-- گردش‌کار ساختاریافته راستی‌آزمایی ادعاها و مستندات
CREATE TABLE IF NOT EXISTS article_claims (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  claim_text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (status IN ('unverified','verified','false','misleading','unverifiable')),
  assessment TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  checked_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  checked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS claim_evidence (
  id TEXT PRIMARY KEY,
  claim_id TEXT NOT NULL REFERENCES article_claims(id) ON DELETE CASCADE,
  source_id TEXT REFERENCES sources(id) ON DELETE SET NULL,
  evidence_title TEXT NOT NULL,
  evidence_url TEXT,
  excerpt TEXT,
  relation TEXT NOT NULL CHECK (relation IN ('supports','contradicts','context')),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_article_claims_article_created ON article_claims(article_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_article_claims_status ON article_claims(status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_claim_evidence_claim_created ON claim_evidence(claim_id, created_at DESC);
