-- Global platform configuration, including public SEO defaults and indexing controls.
CREATE TABLE IF NOT EXISTS discover_settings (
  setting_key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL CHECK (json_valid(value_json)),
  updated_by TEXT REFERENCES discover_users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO discover_settings(setting_key,value_json) VALUES
  ('site.identity','{"name":"Nexauren Discover","tagline":"Explore. Discover. Create."}'),
  ('site.languages','{"default":"en","supported":["en","pt"]}'),
  ('site.seo','{"title_en":"Nexauren Discover — Explore new ideas","title_pt":"Nexauren Discover — Descobre novas ideias","description_en":"Discover useful apps, tools, products, music, art, projects and creators from around the world.","description_pt":"Descobre aplicações, ferramentas, produtos, música, arte, projetos e criadores de todo o mundo."}'),
  ('site.indexing','{"public_indexing_enabled":false,"include_creator_profiles":true,"include_discoveries":true}'),
  ('site.submissions','{"accepting_submissions":true,"manual_review_required":true,"max_discoveries_per_creator_per_day":10}'),
  ('media.policy','{"avatar_max_bytes":2097152,"image_max_bytes":5242880,"max_discovery_images":8,"allowed_mime_types":["image/jpeg","image/png","image/webp","image/avif"]}');
