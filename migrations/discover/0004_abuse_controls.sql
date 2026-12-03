-- Abuse controls: hashed client keys only; raw IP addresses are not stored.
CREATE TABLE IF NOT EXISTS discover_rate_limits (
  key_hash TEXT PRIMARY KEY,
  bucket_start INTEGER NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 0 CHECK (hit_count >= 0),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_discover_rate_limits_bucket
  ON discover_rate_limits(bucket_start);
