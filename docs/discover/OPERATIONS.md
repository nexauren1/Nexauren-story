# NEXAUREN DISCOVER — Staging and production operations

This document describes the safe deployment sequence. The current implementation is on the `staging` branch; it must not be deployed to the live `main` Worker until the acceptance gates are complete.

## 1. Current architecture

- Cloudflare Worker: existing Nexauren Story runtime.
- D1 database binding: `DISCOVER_DB` → `nexauren-discover`.
- Migrations: `migrations/discover/`.
- Firebase Authentication: identity tokens only; Discover records are stored in D1.
- ImageKit: image assets only.
- Public pages and Creator Studio: `/discover/`.
- Native Admin app: `nexauren_discover_admin/`.

The legacy Flutter app in `nexauren_admin/` is the Nexauren Store Admin; do not overwrite it with Discover Admin.

## 2. Local validation

From the repository root:

```bash
npm install
npm run check
npm run build
npm run verify:output
npx wrangler d1 migrations apply nexauren-discover --local
npx wrangler dev
```

The CI workflow runs the source checks, local D1 migration application, website build, generated output checks and Worker dry-run. It never deploys to production and never applies migrations remotely.

For the Kotlin Admin:

```bash
cd nexauren_discover_admin
gradle :app:assembleDebug
```

The CI workflow uploads the debug APK as a build artifact after a successful Android build. This artifact is for testing only, not a signed release.

## 3. Cloudflare Worker secrets

Set these in the Cloudflare dashboard for the Worker environment that is running Discover. Do not put them into Git or client applications:

- `IMAGEKIT_PRIVATE_KEY`
- `IMAGEKIT_PUBLIC_KEY`
- `IMAGEKIT_URL_ENDPOINT`

The ImageKit integration is inactive until these secrets exist. HTTPS image URLs remain available as an alternative.

The Firebase Web API key in the Android build configuration is a client identifier from the existing Firebase web configuration; it is not an admin authorization secret. The Worker verifies signed Firebase ID tokens and checks the D1 admin membership on every admin request.

## 4. D1 migration and remote activation

Before a production deployment:

1. Confirm the account, database name, database ID and Worker binding in Cloudflare.
2. Export/backup the D1 database.
3. Review every unapplied migration.
4. Apply migrations to the intended remote database.
5. Verify `/api/v1/discover/health`.
6. Verify the public and private endpoints with a non-admin, creator and administrator account.
7. Deploy Worker changes only after staging acceptance.

Do not run `wrangler d1 migrations apply ... --remote` from a casual test session.

## 5. First owner bootstrap

The first owner is granted through a deliberate, one-time database operation after the person has:

1. Created a Firebase account.
2. Verified the email address.
3. Signed in to Creator Studio at least once, which creates the corresponding `discover_users` row in D1.

The latest migration keeps public submissions disabled until an active owner exists. After bootstrapping the owner, sign in to the Kotlin Admin and enable `site.submissions.accepting_submissions` when the review team is ready. Keep public indexing disabled until the public pages and destination links have been checked.

Then, from Cloudflare D1 Console, replace the placeholder with the exact email for the intended owner:

```sql
INSERT INTO admin_memberships
  (user_id, role, permissions_json, is_active, granted_at, updated_at)
SELECT
  id, 'owner', '[]', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM discover_users
WHERE email = LOWER('OWNER_EMAIL_HERE')
  AND account_status = 'active'
  AND email_verified = 1
ON CONFLICT(user_id) DO UPDATE SET
  role = 'owner',
  is_active = 1,
  updated_at = CURRENT_TIMESTAMP;
```

Check the result before signing in to the Kotlin Admin:

```sql
SELECT u.email, u.email_verified, m.role, m.is_active
FROM admin_memberships m
JOIN discover_users u ON u.id = m.user_id
WHERE m.role = 'owner';
```

Never grant the owner role based only on a public profile name or a creator handle. Keep exactly the intended owner account(s) and protect D1 access.

## 6. Image upload policy

Current configurable defaults:

- Creator avatar: 2 MiB maximum.
- Discovery image: 5 MiB maximum per image.
- Discovery gallery: 8 images total, including the cover.
- Accepted image MIME types: JPEG, PNG, WebP and AVIF.

No original application package, PDF, book, video, music or arbitrary downloadable product file is uploaded in the first release. Creators link to the external host. D1 stores only metadata and ImageKit identifiers/URLs.

## 7. Indexing

Public indexing is initially disabled in `discover_settings`. Pages carry `noindex` until the owner enables `site.indexing.public_indexing_enabled` through the secured Admin settings API. The sitemap at `/discover/sitemap.xml` is generated only when public indexing is enabled and includes only published public discoveries and public creator profiles.

Before enabling indexing, confirm that discovery detail pages have unique titles/descriptions, working destinations, approved images, accurate structured data, canonical and language alternates. Submit the sitemap in Google Search Console after deployment.

## 8. Security rules

- Never put Cloudflare API tokens, D1 credentials or ImageKit private keys into the browser or APK.
- The mobile Admin talks to the Worker API; it never connects directly to D1.
- Role/ownership checks are performed server-side.
- The first owner is bootstrapped manually; only the owner can grant or revoke other admin memberships.
- Do not publish private account email addresses or internal moderation notes.
- Test with separate visitor, creator, editor, moderator and owner accounts.
- Review reports, copyright requests, backups, rate limits, audit history and removal procedures before accepting public submissions.
