-- NEXAUREN DISCOVER — initial relational foundation
-- Apply only after the schema and target database have been reviewed.
-- All timestamps are stored as UTC ISO-8601 text.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS discover_users (
  id TEXT PRIMARY KEY,
  auth_provider TEXT NOT NULL DEFAULT 'firebase',
  auth_subject TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL COLLATE NOCASE,
  email_verified INTEGER NOT NULL DEFAULT 0 CHECK (email_verified IN (0,1)),
  display_name TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en','pt')),
  account_status TEXT NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active','suspended','deleted')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_discover_users_email_active
  ON discover_users(email) WHERE account_status <> 'deleted';

CREATE TABLE IF NOT EXISTS creator_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES discover_users(id) ON DELETE CASCADE,
  handle TEXT NOT NULL COLLATE NOCASE UNIQUE,
  account_kind TEXT NOT NULL DEFAULT 'person'
    CHECK (account_kind IN ('person','team','business','studio','organization')),
  public_name TEXT NOT NULL,
  headline TEXT NOT NULL DEFAULT '',
  biography TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  avatar_asset_id TEXT,
  website_url TEXT,
  country_code TEXT,
  region TEXT,
  social_links_json TEXT NOT NULL DEFAULT '{}'
    CHECK (json_valid(social_links_json)),
  expertise_json TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(expertise_json)),
  profile_language TEXT NOT NULL DEFAULT 'en' CHECK (profile_language IN ('en','pt')),
  visibility TEXT NOT NULL DEFAULT 'public'
    CHECK (visibility IN ('public','private')),
  verification_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('unverified','pending','verified','rejected')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_creator_profiles_visibility
  ON creator_profiles(visibility, verification_status);

CREATE TABLE IF NOT EXISTS discover_categories (
  id TEXT PRIMARY KEY,
  parent_id TEXT REFERENCES discover_categories(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name_en TEXT NOT NULL,
  name_pt TEXT NOT NULL,
  description_en TEXT NOT NULL DEFAULT '',
  description_pt TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS discoveries (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE RESTRICT,
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  item_type TEXT NOT NULL CHECK (item_type IN (
    'software','website','physical_product','digital_product','music_audio',
    'book_writing','video_film','business_service','education_project',
    'game','art_design','other'
  )),
  title TEXT NOT NULL,
  tagline TEXT NOT NULL,
  short_description TEXT NOT NULL,
  description_markdown TEXT NOT NULL DEFAULT '',
  primary_url TEXT,
  language_code TEXT NOT NULL DEFAULT 'en' CHECK (language_code IN ('en','pt','multi','other')),
  pricing_model TEXT NOT NULL DEFAULT 'not_applicable'
    CHECK (pricing_model IN ('not_applicable','free','freemium','one_time','subscription','quote','varies')),
  price_amount_minor INTEGER CHECK (price_amount_minor IS NULL OR price_amount_minor >= 0),
  price_currency TEXT CHECK (price_currency IS NULL OR length(price_currency) = 3),
  country_code TEXT,
  details_json TEXT NOT NULL DEFAULT '{}'
    CHECK (json_valid(details_json)),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN (
      'draft','pending_review','changes_requested','approved',
      'published','rejected','archived','removed'
    )),
  visibility TEXT NOT NULL DEFAULT 'public'
    CHECK (visibility IN ('public','unlisted','private')),
  is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0,1)),
  featured_rank INTEGER,
  seo_title TEXT,
  seo_description TEXT,
  canonical_url TEXT,
  submitted_at TEXT,
  approved_at TEXT,
  published_at TEXT,
  reviewed_by TEXT REFERENCES discover_users(id) ON DELETE SET NULL,
  reviewed_at TEXT,
  removed_at TEXT,
  removal_reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_discoveries_public_listing
  ON discoveries(status, visibility, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_discoveries_creator
  ON discoveries(creator_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_discoveries_type
  ON discoveries(item_type, status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_discoveries_featured
  ON discoveries(is_featured, featured_rank, published_at DESC);

CREATE TABLE IF NOT EXISTS discovery_categories (
  discovery_id TEXT NOT NULL REFERENCES discoveries(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES discover_categories(id) ON DELETE RESTRICT,
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0,1)),
  PRIMARY KEY (discovery_id, category_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_discovery_single_primary_category
  ON discovery_categories(discovery_id) WHERE is_primary = 1;
CREATE INDEX IF NOT EXISTS idx_discovery_categories_category
  ON discovery_categories(category_id, discovery_id);

CREATE TABLE IF NOT EXISTS discover_tags (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name_en TEXT NOT NULL,
  name_pt TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS discovery_tags (
  discovery_id TEXT NOT NULL REFERENCES discoveries(id) ON DELETE CASCADE,
  tag_id TEXT NOT NULL REFERENCES discover_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (discovery_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_discovery_tags_tag
  ON discovery_tags(tag_id, discovery_id);

CREATE TABLE IF NOT EXISTS discovery_links (
  id TEXT PRIMARY KEY,
  discovery_id TEXT NOT NULL REFERENCES discoveries(id) ON DELETE CASCADE,
  link_type TEXT NOT NULL CHECK (link_type IN (
    'website','demo','download','purchase','stream','watch','read',
    'documentation','source_code','support','contact','social','other'
  )),
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_discovery_links_item
  ON discovery_links(discovery_id, position);

CREATE TABLE IF NOT EXISTS discovery_media (
  id TEXT PRIMARY KEY,
  owner_type TEXT NOT NULL CHECK (owner_type IN ('creator_profile','discovery')),
  owner_id TEXT NOT NULL,
  media_role TEXT NOT NULL CHECK (media_role IN ('avatar','logo','cover','gallery')),
  source_type TEXT NOT NULL CHECK (source_type IN ('external_url','imagekit')),
  asset_url TEXT NOT NULL,
  storage_file_id TEXT,
  mime_type TEXT,
  byte_size INTEGER CHECK (byte_size IS NULL OR byte_size >= 0),
  width INTEGER CHECK (width IS NULL OR width > 0),
  height INTEGER CHECK (height IS NULL OR height > 0),
  alt_text TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0,
  moderation_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (moderation_status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_discovery_media_owner
  ON discovery_media(owner_type, owner_id, position);

CREATE TABLE IF NOT EXISTS discovery_revisions (
  id TEXT PRIMARY KEY,
  discovery_id TEXT NOT NULL REFERENCES discoveries(id) ON DELETE CASCADE,
  revision_number INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json)),
  created_by TEXT NOT NULL REFERENCES discover_users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(discovery_id, revision_number)
);

CREATE TABLE IF NOT EXISTS moderation_events (
  id TEXT PRIMARY KEY,
  discovery_id TEXT NOT NULL REFERENCES discoveries(id) ON DELETE CASCADE,
  actor_user_id TEXT NOT NULL REFERENCES discover_users(id) ON DELETE RESTRICT,
  from_status TEXT,
  to_status TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN (
    'submit','request_changes','approve','publish','reject','archive','restore','remove'
  )),
  creator_message TEXT NOT NULL DEFAULT '',
  internal_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_moderation_events_discovery
  ON moderation_events(discovery_id, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_memberships (
  user_id TEXT PRIMARY KEY REFERENCES discover_users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner','administrator','editor','moderator','analyst')),
  permissions_json TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(permissions_json)),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  granted_by TEXT REFERENCES discover_users(id) ON DELETE SET NULL,
  granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT REFERENCES discover_users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('success','denied','failed')),
  ip_hash TEXT,
  user_agent TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}'
    CHECK (json_valid(metadata_json)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_created
  ON admin_audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_target
  ON admin_audit_log(target_type, target_id, created_at DESC);

CREATE TABLE IF NOT EXISTS content_reports (
  id TEXT PRIMARY KEY,
  reporter_user_id TEXT REFERENCES discover_users(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('discovery','creator_profile')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN (
    'spam','misleading','impersonation','harmful','copyright',
    'broken_link','privacy','other'
  )),
  details TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open','in_review','resolved','dismissed')),
  assigned_to TEXT REFERENCES discover_users(id) ON DELETE SET NULL,
  resolution_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_content_reports_queue
  ON content_reports(status, created_at DESC);

CREATE TABLE IF NOT EXISTS rights_requests (
  id TEXT PRIMARY KEY,
  claimant_name TEXT NOT NULL,
  claimant_email TEXT NOT NULL,
  claim_type TEXT NOT NULL CHECK (claim_type IN ('copyright','trademark','privacy','other')),
  target_url TEXT NOT NULL,
  target_discovery_id TEXT REFERENCES discoveries(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  evidence_urls_json TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(evidence_urls_json)),
  status TEXT NOT NULL DEFAULT 'received'
    CHECK (status IN ('received','reviewing','more_information','action_taken','rejected','closed')),
  assigned_to TEXT REFERENCES discover_users(id) ON DELETE SET NULL,
  resolution_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_rights_requests_queue
  ON rights_requests(status, created_at DESC);

CREATE TABLE IF NOT EXISTS discovery_favorites (
  user_id TEXT NOT NULL REFERENCES discover_users(id) ON DELETE CASCADE,
  discovery_id TEXT NOT NULL REFERENCES discoveries(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, discovery_id)
);

CREATE TABLE IF NOT EXISTS creator_follows (
  follower_user_id TEXT NOT NULL REFERENCES discover_users(id) ON DELETE CASCADE,
  creator_profile_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (follower_user_id, creator_profile_id)
);

CREATE TABLE IF NOT EXISTS creator_notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES discover_users(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  related_type TEXT,
  related_id TEXT,
  is_read INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_creator_notifications_user
  ON creator_notifications(user_id, is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS discovery_daily_metrics (
  metric_date TEXT NOT NULL,
  discovery_id TEXT NOT NULL REFERENCES discoveries(id) ON DELETE CASCADE,
  page_views INTEGER NOT NULL DEFAULT 0 CHECK (page_views >= 0),
  outbound_clicks INTEGER NOT NULL DEFAULT 0 CHECK (outbound_clicks >= 0),
  favorites_added INTEGER NOT NULL DEFAULT 0 CHECK (favorites_added >= 0),
  PRIMARY KEY(metric_date, discovery_id)
);

CREATE INDEX IF NOT EXISTS idx_discovery_metrics_item
  ON discovery_daily_metrics(discovery_id, metric_date DESC);

INSERT OR IGNORE INTO discover_categories
  (id, parent_id, slug, name_en, name_pt, description_en, description_pt, icon, sort_order)
VALUES
  ('technology-apps', NULL, 'technology-apps', 'Technology & Apps', 'Tecnologia e Aplicações',
   'Apps, software, online tools, AI and technology projects.',
   'Aplicações, software, ferramentas online, IA e projetos tecnológicos.', 'laptop', 1),
  ('music-audio', NULL, 'music-audio', 'Music & Audio', 'Música e Áudio',
   'Music, albums, podcasts, instrumentals and audio projects.',
   'Música, álbuns, podcasts, instrumentais e projetos de áudio.', 'headphones', 2),
  ('art-design', NULL, 'art-design', 'Art & Design', 'Arte e Design',
   'Illustration, photography, visual art, animation and design.',
   'Ilustração, fotografia, arte visual, animação e design.', 'palette', 3),
  ('books-writing', NULL, 'books-writing', 'Books & Writing', 'Livros e Escrita',
   'Books, ebooks, articles, stories, poetry and writing projects.',
   'Livros, ebooks, artigos, histórias, poesia e projetos de escrita.', 'book-open', 4),
  ('video-film', NULL, 'video-film', 'Video & Film', 'Vídeo e Cinema',
   'Short films, documentaries, animation and educational video.',
   'Curtas-metragens, documentários, animação e vídeos educativos.', 'clapperboard', 5),
  ('products-businesses', NULL, 'products-businesses', 'Products & Businesses', 'Produtos e Negócios',
   'Physical products, digital products, brands, businesses and services.',
   'Produtos físicos, produtos digitais, marcas, empresas e serviços.', 'store', 6),
  ('education-projects', NULL, 'education-projects', 'Education & Projects', 'Educação e Projetos',
   'Learning resources, school projects, research and inventions.',
   'Recursos educativos, projetos escolares, pesquisa e invenções.', 'graduation-cap', 7),
  ('games-entertainment', NULL, 'games-entertainment', 'Games & Entertainment', 'Jogos e Entretenimento',
   'Games, interactive experiences and entertainment projects.',
   'Jogos, experiências interativas e projetos de entretenimento.', 'gamepad-2', 8);
