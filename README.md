# Nexauren

Nexauren is a browser-first platform of practical online tools for documents, images, QR codes, text, audio, conversion and everyday digital tasks.

## Website architecture

The public Tools site is served at **https://tools.nexaurenstory.com/** and uses **HTML, CSS and vanilla JavaScript**.

- `worker.js` is the Cloudflare Worker runtime and serves dynamic tool pages.
- `worker/pages.js` renders the searchable tools directory, 11 tool categories, 107 tool pages, account pages and essential information pages on demand.
- `public/` contains the bilingual homepages, shared visual system, browser tools and five specialist QR tool experiences.
- `data/activeTools.json` is the active catalogue for the 107 published tools.
- `public/translations/en.json` supplies English names and descriptions for the Portuguese catalogue.
- `scripts/build.mjs` prepares browser assets, page metadata, sitemap and robots.txt.
- Firebase Authentication and Firestore continue to support account sign-in, favourites, activity history and dynamic QR ownership.
- Image, text, audio and PDF operations that support local processing run in the visitor's browser.

The old Discover product and Android app catalogue are retired from the public website and excluded from production builds. Historical source and migration files remain in Git for reference; deployment no longer binds or migrates the old Discover database.

## Public routes

- `/` and `/pt/` — redesigned, bilingual homepages. SEO titles and descriptions are in English on both language versions.
- `/tools/` and `/pt/tools/` — searchable online tools directories.
- 107 dedicated tool pages and 11 category pages, rendered in both languages. Five specialist QR pages use authored HTML and JavaScript.
- `/account/` and `/pt/account/` — Firebase account, favourites and recent activity.
- `/about/`, `/contact/`, `/privacy/`, `/terms/`, `/cookies/`, `/faq/`, `/story/` and `/legal-notice/` in both languages.
- `/r/{id}` — dynamic QR destination resolver.

Legacy `/apps/` links redirect to the tools directory. Legacy `/discover/` routes return HTTP 410. App-development pages redirect to Contact.

The editorial blog remains at https://www.nexaurenstory.com/.

- Nexauren Discover is connected at https://discover.nexaurenstory.com/.
- `https://nexaurenstory.com/` redirects to Tools; `www.nexaurenstory.com` remains the editorial blog.

## Local development

Requires Node.js 24.12.0 or newer.

```sh
npm install
npm run check
npm run build
npm run verify:output
npm run dev
```

## Cloudflare Workers

In Workers Builds, configure:

- Root directory: repository root.
- Build command: `npm run build`.
- Deploy command: `npx wrangler deploy`.
- Production branch: `main`.
- Node.js version: `24.12.0` or newer.

`wrangler.jsonc` declares `worker.js` as the entry point, binds `dist/` as `ASSETS`, and configures the apex and `tools.nexaurenstory.com` custom domains. The build must run before Wrangler deploys.

## Firebase

Firebase project: `nexauren-story-e10727`.

Firebase Authentication and Firestore continue to support account features and dynamic QR link ownership. Keep Firestore and Storage security rules published in the Firebase Console. Never put service-account keys or Admin SDK credentials in browser or Worker code.

The Firebase web API key is public client configuration; access control must remain enforced by Firebase Authentication and Firestore Rules.

## Build validation

`npm run check` validates the catalogue, dynamic routes, tool engines, English SEO metadata, responsive theme and authentication routes.

`npm run verify:output` verifies static browser assets, the bilingual sitemap and Worker-rendered pages, including all 107 tools and 11 categories. It also confirms that the retired Apps and Discover products are not published.
