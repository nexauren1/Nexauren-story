-- Keep public submissions closed until the first active owner has been bootstrapped.
-- The owner can enable submissions later from Discover Admin settings.
UPDATE discover_settings
SET value_json = json_set(value_json, '$.accepting_submissions', json('false')),
    updated_at = CURRENT_TIMESTAMP
WHERE setting_key = 'site.submissions'
  AND NOT EXISTS (
    SELECT 1 FROM admin_memberships
    WHERE role = 'owner' AND is_active = 1
  );
