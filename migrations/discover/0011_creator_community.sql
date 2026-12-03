-- Creator community interactions, comment threads and onboarding interests.
ALTER TABLE discover_users ADD COLUMN preferences_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(preferences_json));
ALTER TABLE discover_users ADD COLUMN preferences_completed_at TEXT;

CREATE TABLE IF NOT EXISTS discovery_comments (
  id TEXT PRIMARY KEY,
  discovery_id TEXT NOT NULL REFERENCES discoveries(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES discover_users(id) ON DELETE CASCADE,
  parent_id TEXT REFERENCES discovery_comments(id) ON DELETE CASCADE,
  comment_text TEXT NOT NULL CHECK (length(comment_text) BETWEEN 2 AND 1200),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','hidden')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_discovery_comments_public ON discovery_comments(discovery_id,status,created_at ASC);
CREATE INDEX IF NOT EXISTS idx_discovery_comments_user ON discovery_comments(user_id,created_at DESC);
