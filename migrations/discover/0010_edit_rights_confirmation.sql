-- Record legal rights confirmation for proposed edits to published discoveries.
ALTER TABLE discovery_edit_submissions ADD COLUMN rights_confirmed_at TEXT;
ALTER TABLE discovery_edit_submissions ADD COLUMN rights_declaration_version TEXT;
