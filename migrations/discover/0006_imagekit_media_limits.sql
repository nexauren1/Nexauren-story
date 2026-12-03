-- Reduce Discover uploads to 1 MiB per image and three images per discovery.
UPDATE discover_settings
SET value_json = json_set(
  value_json,
  '$.avatar_max_bytes', 1048576,
  '$.image_max_bytes', 1048576,
  '$.max_discovery_images', 3
),
updated_at = CURRENT_TIMESTAMP
WHERE setting_key = 'media.policy';
