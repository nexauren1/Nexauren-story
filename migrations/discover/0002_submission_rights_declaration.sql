-- Record the creator's rights declaration at the moment a submission enters review.
ALTER TABLE discoveries ADD COLUMN rights_confirmed_at TEXT;
ALTER TABLE discoveries ADD COLUMN rights_declaration_version TEXT;
