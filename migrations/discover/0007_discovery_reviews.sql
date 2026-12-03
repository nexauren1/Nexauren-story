-- Nexauren Discover — community ratings and reviews
-- One rating/review per verified account and discovery.

CREATE TABLE IF NOT EXISTS discovery_reviews (
  id TEXT PRIMARY KEY,
  discovery_id TEXT NOT NULL REFERENCES discoveries(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES discover_users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT NOT NULL DEFAULT '' CHECK (length(review_text) <= 1600),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','hidden')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(discovery_id,user_id)
);

CREATE INDEX IF NOT EXISTS idx_discovery_reviews_public
  ON discovery_reviews(discovery_id,status,created_at DESC);

CREATE INDEX IF NOT EXISTS idx_discovery_reviews_user
  ON discovery_reviews(user_id,updated_at DESC);
