-- Creator edit proposals for already-published discoveries.
-- The approved public version remains unchanged until an administrator approves a proposal.

CREATE TABLE IF NOT EXISTS discovery_edit_submissions (
  id TEXT PRIMARY KEY,
  discovery_id TEXT NOT NULL REFERENCES discoveries(id) ON DELETE CASCADE,
  creator_user_id TEXT NOT NULL REFERENCES discover_users(id) ON DELETE CASCADE,
  snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json)),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','pending_review','changes_requested','approved','rejected')),
  creator_message TEXT NOT NULL DEFAULT '',
  submitted_at TEXT,
  reviewed_by TEXT REFERENCES discover_users(id) ON DELETE SET NULL,
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_discovery_edit_active
  ON discovery_edit_submissions(discovery_id)
  WHERE status IN ('draft','pending_review','changes_requested');

CREATE INDEX IF NOT EXISTS idx_discovery_edit_review_queue
  ON discovery_edit_submissions(status, submitted_at ASC);
