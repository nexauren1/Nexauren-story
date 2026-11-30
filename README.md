# Nexauren Story

Portal de ferramentas online gratuitas e conteúdo tecnológico, com conta pessoal, favoritos e catálogo de aplicações Android. O blog é publicado separadamente no Blogger.

## Stack
- Astro 7 + TypeScript
- React components (client islands)
- Tailwind CSS 4
- Firebase Authentication (Google and email/password)
- Cloud Firestore
- Cloudflare Workers Static Assets (Workers Builds)
- pdf-lib for browser-based PDF operations

## Public tools

O catálogo público tem **83 ferramentas activas**, distribuídas por onze categorias. Cada ferramenta tem uma página dedicada e operações próprias; os cartões só são publicados depois de existir um motor de processamento.

### Image — 11 tools
- Resize image; crop image; image watermark; rotate and flip image.
- Image information; grayscale conversion; colour inversion; image format conversion; horizontal flip; image-to-Base64.

### PDF — 13 tools
- PDF optimiser; merge PDFs; split PDFs; rotate PDFs; PDF inspection.
- Page count; metadata viewer; extract page ranges; remove pages; reorder pages; rotate pages; duplicate pages; clear metadata.

### Text — 21 tools
- Text toolbox; text case converter; find and replace; word counter; character counter; password generator.
- Uppercase; lowercase; title case; clean spaces and lines; sort lines; remove duplicate lines; reverse lines; URL slug; Base64 encode/decode; URL encode/decode; JSON formatter/minifier; CSV to JSON.

### Converters — 5 tools
- HTML escape/unescape; JSON to CSV; text to binary; binary to text.

### Generators — 5 tools
- SHA-256 hash; random number; Lorem text; UID/UUID identifier generation.

### Calculators — 2 tools
- Unit conversion; percentage calculation.

### Developer — 6 tools
- JSON validation; JWT decoding; regular-expression testing; URL parsing; CSS minification; timestamp conversion.

### Colours and design — 3 tools
- Contrast checking; HEX to RGB; RGB to HEX.

### Date and time — 4 tools
- Date difference; weekday finder; days in month; ISO week.

### QR Codes — 4 tools
- Dynamic QR codes with editable destinations; static QR generation for websites, text, Wi-Fi, email, phone, SMS and contacts.
- Wi-Fi QR generation and QR scanning from camera or uploaded image.

### Audio — 9 tools
- Audio cutter; volume normaliser; audio information; silence trimming; gain adjustment; fade-in; fade-out; reverse audio; speed adjustment.

The image, PDF, audio and text operations run in the browser. Tool descriptions state format and output limitations; file processing does not upload source files to Nexauren servers.

## Dynamic QR deployment

- Publish the updated Firestore rules before enabling dynamic QR links: `firebase deploy --only firestore:rules` from a Firebase CLI session connected to project `nexauren-story-e8327`, or use the Firebase Console Rules editor.
- Confirm `nexaurenstory.com` is an authorised domain in Firebase Authentication. Google sign-in also depends on the OAuth configuration for that domain.
- The Cloudflare Workers build does not deploy Firestore rules. Dynamic QR management remains unavailable until those rules are published.
- Static QR generation and QR scanning run locally in the browser. The dynamic QR destination is stored in Firestore and can be changed by its owner. No scan analytics or custom domain feature is included in this initial version.

## Languages
- English and Portuguese have separate, crawlable URLs for the new QR and UID tools, with reciprocal hreflang annotations and separate static category directories under `/pt/`.
- Legacy Astro pages still use the existing language selector while they are migrated.
- The language selector is available in the desktop header and mobile menu.
- The selected language is saved in the browser and applied across navigation, tool pages, descriptions, controls, account screens and legal information.
- The official blog is hosted separately on Blogger; the portal sends blog visitors to the Blogger site.


## Homepage, language routing and analytics

- The homepage is a visitor-first welcome page. It asks what the visitor wants to achieve and directs them to the relevant area; the full tool catalogue stays on `/tools`.
- English and Portuguese homepages are maintained separately at `public/index.html` and `public/pt/index.html`.
- `scripts/generate-static-pages.mjs` generates the English and Portuguese tool directories and all category pages from `src/data/activeTools.json`.
- `public/language-sync.js` keeps the selected language across static pages and maps navigation to Portuguese app/category routes where a Portuguese page exists. Legacy Astro pages continue to use the language selector in `SiteLayout.astro`.
- `scripts/inject-site-enhancements.mjs` runs in the build lifecycle and inserts Google Analytics 4 (`G-9026ZTZKZ7`), the shared visual overrides and the language helper into every generated HTML page.
- Analytics consent starts as denied. The bilingual consent prompt enables analytics storage only after the visitor chooses to allow it; rejecting keeps analytics storage disabled.
- `scripts/verify-output.mjs` checks that every generated HTML page contains the analytics tag, language helper and shared stylesheet.

## Catalogue rules

- src/data/activeTools.json is the source of truth for public tool and category cards.
- Every public tool must have a dedicated Astro or static HTML page at the exact path declared in that file.
- The wider src/data/toolCatalog.json is retained for future development, but its entries are not advertised as live tools until they have a dedicated, tested page.
- New QR/UID pages are plain static HTML with shared CSS and browser JavaScript; they do not require Astro at runtime. Legacy routes remain Astro while the site is migrated incrementally.
- Dynamic QR links use Firebase Authentication and a Firestore collection named `dynamicQrCodes`. The short-link resolver is `/r/{id}` and must remain publicly readable only for active links.
- npm run check:catalog validates IDs, categories and the presence of each dedicated page.
- The public catalogue searches in Portuguese and English, ignores accents, supports multi-word queries and common task aliases, and keeps search/category filters in shareable URL parameters.
- Press `/` on the catalogue page to focus search; use `Escape` to clear the current query.
- `npm run check:search` tests bilingual matching against all 83 active catalogue entries.
- `npm run check:translations` checks required English labels, catalogue coverage and inline translation script syntax.
- scripts/verify-output.mjs validates generated tool pages, catalogue links, sitemap entries and private admin exclusion.

## Account and synchronization
- Firebase sign-in with Google or email/password.
- Browser-local session persistence.
- User profiles stored under users/{uid}.
- Favorites and recent tool activity stored in user-scoped Firestore subcollections.
- Account dashboard and favorite buttons use Firestore real-time listeners.
- Use the same Firebase account (the same Firebase UID) on each device to see synchronized data.
- If Google and email/password were created as separate Firebase identities, those identities need to be linked in Firebase Authentication before their data can be shared under one UID.

## Local development

Requires Node.js 24.12.0 or newer.

    npm install
    cp .env.example .env
    npm run dev

Set the PUBLIC_FIREBASE_* variables in .env using the Firebase Web app configuration.

## Cloudflare Workers (Workers Builds)

The site is deployed as a static-asset Worker named `nexauren-story`.

Configure the connected Worker in **Workers Builds → Settings → Build**:
- Root directory: repository root (`.`).
- Build command: `npm run build`.
- Deploy command: `npx wrangler deploy`.
- Production branch: `main`.
- Node.js version: `24.12.0` or newer.
- Add the `PUBLIC_FIREBASE_*` variables under **Workers Builds → Settings → Variables and Secrets**.

The file `wrangler.jsonc` declares the Worker name and serves the Astro build output from `./dist`. Wrangler is installed locally in this repository; do not rely on an interactive `npx` install. The CI validates the Wrangler configuration with a dry run after building the site.

To deploy manually from a session authenticated with Cloudflare:
```sh
npm install
npm run deploy:worker
```

A successful GitHub build is not proof of a successful production deployment. Check the Cloudflare Worker build result and test the public domain after each release.

## Routes
- / — bilingual home page (English default, Portuguese available)
- /tools — searchable public catalogue with category filters
- /tools/image, /tools/pdf, /tools/qr, /tools/text, /tools/audio, /tools/converters, /tools/generators, /tools/calculators, /tools/developer, /tools/colors, /tools/dates — category pages
- 83 dedicated tool pages across eleven categories
- /account — account, favorites and activity
- /apps — Android app catalogue with individual pages at /apps/image-tools, /apps/pdf-max, /apps/qr-studio, /apps/archiver and /apps/music-player
- /pt/apps/ — Portuguese Android app catalogue with separate pages under /pt/apps/
- Blog externo: https://www.nexaurenstory.com/ (Blogger on the www subdomain; legacy /blog routes redirect there)
- /about and /contact — public information pages
- /privacy, /terms
- Blog editorial management is handled in Blogger; no local article CMS is included.

## Firebase setup
- Project ID: nexauren-story-e8327
- Firestore location: africa-south1

1. Publish firestore.rules in Cloud Firestore.
2. Enable Google and Email/Password under Authentication → Sign-in method.
3. Add nexaurenstory.com and www.nexaurenstory.com under Authentication → Settings → Authorized domains.
4. Add the exact Worker preview hostname if it is used for testing or sign-in.
5. Verify Firestore security rules allow an authenticated user to read and write only their own users/{uid} data.

Never place service-account keys in browser code or commit them to this repository.

## Future plan architecture

The portal launches free-first. `src/lib/plan-access.ts` centralises the future feature-entitlement model and keeps Premium disabled by default. It does not activate billing, subscriptions or client-side paywalls. Before any paid feature is released, entitlement checks must be backed by a trusted server-side source; browser-provided plan values must never grant access. Core basic tools should remain available without an account.

## Quality checks

The pull-request workflow runs TypeScript checks, translation validation, bilingual catalogue search tests, catalogue route checks, QR/UID tool checks, individual Android app page checks, a production build and generated-output/sitemap verification. These checks catch structural regressions; each browser-based tool still needs hands-on testing with representative files and devices before being described as fully verified.


## Individual Android product pages

- Each Nexauren Android product has its own English and Portuguese URL under `/apps/{slug}` and `/pt/apps/{slug}`.
- Product pages include unique titles, descriptions, canonical URLs, hreflang, Open Graph metadata and SoftwareApplication structured data.
- The product page checks the `storeApps/{appId}` record and exposes a download button only for a published direct APK from an approved Nexauren-controlled domain or Firebase Storage.
- The store catalogue, homepage cards and item-list structured data link to the individual product pages.

## Nexauren Store e Nexauren Admin

- A rota **/apps** é o catálogo público Nexauren Store; na primeira fase apresenta apenas aplicações Android próprias.
- O catálogo lê documentos publicados em **storeApps/{appId}** no Firestore. Se a coleção ainda não tiver registos, apresenta uma lista inicial de reserva para não deixar a página vazia.
- O Admin Flutter/Dart fica em **nexauren_admin/** e usa Firebase Authentication mais o custom claim **admin: true**.
- As versões vivem em **storeApps/{appId}/versions/{versionCode}**. Rascunhos não são visíveis ao público; ao publicar uma versão, a ligação APK e a versão mais recente são atualizadas na aplicação.
- O alojamento inicial dos APKs é feito em GitHub Releases. O Admin guarda a ligação HTTPS direta do asset; não contém tokens do GitHub e não faz upload binário.
- Para configurar e compilar o Admin, segue **nexauren_admin/README.md**.
