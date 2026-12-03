-- Restore the agreed Nexauren Discover media limits after the initial restriction.
UPDATE discover_settings
SET value_json = json_set(
  value_json,
  '$.avatar_max_bytes', 2097152,
  '$.image_max_bytes', 5242880,
  '$.max_discovery_images', 8
),
updated_at = CURRENT_TIMESTAMP
WHERE setting_key = 'media.policy';
