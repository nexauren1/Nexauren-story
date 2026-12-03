# NEXAUREN DISCOVER — Product & Technical Specification

**Status:** foundation / staging  
**Public route base:** `/discover/`  
**Creator workspace:** `/discover/studio/`  
**Admin client:** separate native Android app in Kotlin  
**Primary language pair:** Portuguese and English  
**Runtime:** existing Cloudflare Worker + D1; ImageKit for image assets  
**Production safety:** all current work stays on the `staging` branch until reviewed and tested.

## 1. Product purpose

Nexauren Discover is a global discovery directory where independent creators, teams and businesses can introduce useful, interesting or original work. It is not a checkout marketplace in the first release: each listing points visitors to the creator's official website, store, download page, video, streaming platform, repository or contact destination.

A listing is a structured editorial page, not just a title and URL. The platform supplies the page layout, guided form, category-specific fields, moderation, discovery navigation and search metadata.

## 2. Account model

### 2.1 Nexauren account
A visitor creates or signs into a Nexauren account. Authentication remains separate from Discover's business data. The initial integration should reuse the existing Firebase Authentication identity, while storing Discover account/profile/listing data in D1. The Worker must verify every identity token and enforce permissions server-side.

Account states: `active`, `suspended`, `deleted`. Email verification is required before a user can submit public content. Sign-up and submission endpoints need rate limiting and abuse protection.

### 2.2 Nex Creator
A signed-in user can create a public **Nex Creator** profile. Creating an account and publishing a creator profile are separate steps. The profile wizard collects:

- Public display name (person, studio, team or business).
- Unique handle, used in the public URL.
- Avatar/logo, supplied as a validated HTTPS image URL or uploaded image.
- Short headline and detailed biography.
- Country/region (optional and controlled by the creator).
- Website/portfolio link.
- Social links (optional, individually validated).
- Areas of work and preferred categories.
- Public visibility setting and profile-language preference.

Private account email, authentication identifiers and security data are never shown on the public profile. The creator can preview the public page before saving. Public creator pages can later use Google's `ProfilePage` structured data when they genuinely describe one person or organization.

### 2.3 Creator workspace
The workspace is private and requires sign-in:

- Overview: profile completeness, listing status and recent activity.
- My Discoveries: drafts, pending review, published, changes requested, rejected and archived.
- Create a discovery.
- Edit and preview a draft.
- Submit for review and see review notes.
- Manage public profile and image.
- Favorites and account settings (later phase).
- Notifications and support requests (later phase).

Drafts save automatically where possible. The user must be able to save and return without completing every field.

## 3. Discovery model: type first, category second

Do not treat category and product type as the same field.

1. The creator chooses **what they are publishing** (for example: mobile app, website/tool, physical product, digital product, music, book, video, service, educational project or game).
2. The creator chooses one primary category and optional secondary categories/tags.
3. Discover displays the matching guided form for the selected type.
4. The creator completes the shared fields and type-specific details.
5. The creator previews the final public page, saves a draft or submits it for review.

This allows, for example, a digital product to be listed under Education, Art & Design or Technology, without forcing its category to define its commercial format.

### 3.1 Shared listing fields
Every discovery uses a common structured record:

- Name/title.
- Tagline that clearly says what it is.
- Short summary for cards and search results.
- Detailed description with supported formatting.
- Main destination URL (where visitors can use, buy, watch, read, download or learn more).
- One primary category; optional additional categories.
- Tags/keywords.
- Language.
- Creator attribution.
- Cover/logo and optional gallery images.
- Optional price/pricing model and currency.
- Optional country/market.
- Accessibility text for images.
- Optional extra links (demo, download, purchase, documentation, source code, support, social).
- SEO title and description, generated defaults with creator/admin override.

Use direct destination links. Do not accept link shorteners as the canonical destination. URLs must be validated and use HTTPS except for explicitly supported legacy cases.

### 3.2 Type-specific forms

**Software / mobile app**
- Platforms and operating systems.
- App type and main purpose.
- Version (optional), minimum requirements (optional).
- Official store/download links (Google Play, APKPure, App Store, GitHub or official website).
- Pricing model.
- Screenshots and optional demo video link.

**Website / online tool**
- Website URL, tool purpose, supported devices/browsers, access model, pricing, key features, optional demo/documentation link.

**Physical product**
- Product type, brand, model, materials/specifications, condition (new/used/handmade/other), price, currency, availability, variants (size/colour/model), shipping regions, seller/business link and purchase/contact link.
- Discover describes and directs; it does not process payments or maintain stock in the first release.

**Digital product**
- Product format (template, design asset, course, preset, document, software asset or other), what is included, compatible software/platform, licence/usage rights, update/support policy, price and external purchase/delivery URL.
- Original downloadable files remain hosted by the creator or an external provider in the first release.

**Music / audio**
- Artist/creator, release type (single, EP, album, podcast, instrumental, sound effect or other), genre, language, release date, duration (optional), streaming/listening links and rights/ownership confirmation.

**Book / writing**
- Author, format, language, genre/subject, publisher (optional), ISBN (optional), page/word count (optional), publication date, sample/preview link and purchase/reading link.

**Video / film**
- Video type, creator, language, duration, release date, subtitles/captions, platform and direct watch link.

**Business / service**
- Business or service name, service type, short offer, areas served, country/region, contact or booking link, website, pricing model/range and opening/contact details (optional).

**Education / project**
- Project type, target education level/audience, subject areas, learning objectives, what is needed, project status, references/sources and resource/demo link.

**Game / interactive experience**
- Genre, platforms, player mode, age/content rating where available, supported devices, pricing and official play/download page.

**Art / design**
- Art form, creator/collective, style/medium, year, project context, portfolio/gallery links and licence/permission statement where relevant.

**Other**
- A complete shared form plus a required explanation of why the item does not fit an existing type. Admin may suggest a better type/category during review.

Fields shown in the form must be driven by versioned form definitions, not hard-coded independently in several pages. Server-side validation remains authoritative; hiding a field in the browser never makes it optional to the API.

## 4. Media, uploads and external links

The first release does not accept original app packages, books, audio, videos or general downloadable product files. Those remain on external services. The platform stores text/metadata and image assets only.

Images can be supplied by:
- A direct HTTPS image URL; or
- An upload through a short-lived server-authorized ImageKit upload flow.

Store only the resulting asset URL/file identifier and metadata in D1, never the image binary. Validate actual MIME type, byte size, dimensions, ownership context and allowed image formats on the upload path. Do not trust the filename or browser-supplied content type.

Initial configurable limits:
- Creator avatar/logo: maximum 1 MiB.
- Listing cover/gallery image: maximum 1 MiB per image.
- A discovery may contain up to 3 images total, including its cover.
- Up to 8 listing images including the cover.
- No video or original-product-file upload in release one; use an external video/content link.

Keep these limits in one shared policy/config file so the Admin, web client and API use the same rules. Image URL and upload must lead to the same media validation path. External images must not be fetched server-side without SSRF-safe handling.

## 5. Submission and moderation lifecycle

Statuses:

- `draft`: private and editable by its owner.
- `pending_review`: submitted and waiting for a moderator.
- `changes_requested`: creator must update the listing.
- `approved`: passed review, awaiting publication.
- `published`: public and eligible for indexing.
- `rejected`: not accepted; reason is visible to the creator.
- `archived`: no longer promoted/publicly listed.
- `removed`: taken down by an authorized administrator for policy/legal reasons.

Every transition is performed by a server-side service that checks the current state and actor permissions. Each review decision stores reviewer, timestamp, decision, private internal note and creator-visible note. Creators can resubmit after requested changes. Admin actions are auditable.

Review checklist:
- Does the submission fit the selected type/category?
- Is the description understandable and accurate?
- Does the primary link work and represent the item?
- Are images owned, licensed or otherwise permitted?
- Is the submission duplicate, misleading, spam or unsafe?
- Are pricing, claims and availability presented honestly?
- Is there enough unique information for a useful public page?

A creator cannot approve or publish their own listing. The public site never renders drafts, pending, rejected, removed or private records.

## 6. Reports, rights and trust

Visitors can report a public discovery or creator profile using a reason and optional details. Report reasons include spam, misleading information, impersonation, harmful/illegal content, copyright/trademark concern, broken destination and other.

Copyright/removal requests are tracked separately with claimant contact, target URL/record, claim description, supporting links/documents, status and resolution history. Only authorized staff can resolve a rights request or remove a public item. Publish a clear contact and policy process before opening public submissions.

## 7. Public website pages

- Discover home: search, selected discoveries, newest, trending, categories, rising creators and editorial selections.
- Explore: search, sort and filters.
- Category landing pages.
- Trending and Featured pages.
- Public creator directory and public creator profile.
- Individual discovery page.
- Submit / creator onboarding entry points.
- About, guidelines, privacy, terms and contact.

A public discovery page should show the work first: title, concise value statement, media, category, full description, specifications, price if applicable, creator, official destination buttons, other links and related discoveries. Display a clear note that links lead to external destinations where appropriate.

## 8. Admin — separate native Android application in Kotlin

The Admin is not a hidden website page and is not the existing Flutter Store Admin. The existing `nexauren_admin/` directory is a legacy Flutter application for the Nexauren app catalogue and must remain untouched until a deliberate replacement/migration is ready.

The new Nexauren Discover Admin is a native Android/Kotlin application. It communicates only with authenticated Worker API endpoints. It never stores D1 credentials or connects directly to D1.

Initial Admin sections:
- Secure sign-in and session.
- Dashboard and operational metrics.
- Review queue and detailed moderation workspace.
- Discoveries: create, edit, publish, archive and remove.
- Categories, tags and form definitions.
- Creator profiles and verification.
- User accounts, suspensions and appeals.
- Reports and copyright/removal requests.
- Featured placements and editorial selections.
- SEO and indexing controls.
- Analytics.
- Global configuration.
- Admin roles and permission assignments.
- Immutable-style audit history (append-only from the application).

Roles planned: owner, administrator, editor, moderator and analyst. Permission checks are always enforced by the API, even if the Android app hides an action.

## 9. Technical architecture

- Public website and private Creator workspace: existing Cloudflare Worker, rendered HTML/CSS/vanilla JavaScript, bilingual.
- API: versioned endpoints under `/api/v1/discover/`.
- Primary Discover database: Cloudflare D1, accessed only through the Worker binding `DISCOVER_DB`.
- Authentication: existing Firebase Authentication identity, verified by the Worker before private operations. Firebase is identity only; Discover records live in D1.
- Image assets: ImageKit, using short-lived server-generated upload authorization.
- Code and schema: GitHub; D1 schema changes are versioned SQL migrations.
- Admin: native Android/Kotlin client of the same API.
- Original content files: external links in release one.

API route families:
- Public read: categories, search/list, detail pages, creator profiles.
- Signed-in creator: profile CRUD, discovery drafts, validation, submit/resubmit, own activity.
- Admin: review queue, decisions, content management, users, categories, reports, featured content, configuration, analytics and audit records.
- Upload authorization: issue short-lived image upload parameters after checking account, role, owner and per-file policy.

No public endpoint may expose private email addresses, moderation notes, internal admin data or unpublished records. Authorize ownership and roles for each record operation, not only at login.

## 10. Search and indexing

- Render public pages as crawlable HTML from the Worker.
- Give every published discovery and public creator profile a stable canonical URL.
- Use unique title, description, canonical, Open Graph and hreflang metadata.
- Add type-appropriate structured data only where the page content truly supports it (for example SoftwareApplication, Product or ProfilePage).
- Sitemap includes only public, published and indexable routes.
- Draft, pending, changes-requested, rejected, removed, unlisted and incomplete pages are excluded from the sitemap and marked `noindex` where they can be reached.
- Validate structured data and inspect URLs in Search Console. Structured data improves machine understanding but does not guarantee a rich result or indexing.

## 11. Build order and acceptance gates

1. **Foundation (current):** product specification, category/type taxonomy, form schemas, D1 binding and initial migration. No production deploy and no remote migration until reviewed.
2. **API/security:** identity verification, creator/admin authorization, request validation, rate limiting and D1 repository services.
3. **Creator accounts:** sign-in integration, Nex Creator profile, public profile, avatar URL/upload.
4. **Discovery editor:** draft workflow, type-specific forms, media and link validation, preview and autosave.
5. **Moderation/Admin API:** review queue, decisions, reports, content/user/category management and audit history.
6. **Public discovery:** home, Explore, category, detail and creator pages; sitemap and SEO.
7. **Native Kotlin Admin:** dashboard, moderation and complete management modules using the API.
8. **Hardening:** automated tests, security review, mobile QA, accessibility, abuse controls, backup/restore rehearsal and deployment checklist.

A milestone is not considered complete because the page exists. It is complete only when its API, validation, permissions, database operations, loading/error states and tests work together.
