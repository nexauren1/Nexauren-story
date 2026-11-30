# Nexauren

A bilingual digital platform for Nexauren online tools and Android products.

## Website stack

The website uses **HTML, CSS and vanilla JavaScript**. It does not use Astro, React, TypeScript or Tailwind.

- `worker.js` is the Cloudflare Worker runtime. It handles requests before serving assets, applies response security headers and exposes dynamic API routes.
- `public/` contains the website's HTML, CSS, browser JavaScript and static product assets.
- `scripts/build.mjs` creates the bilingual public pages and prepares the Worker asset directory in `dist/`.
- Firebase Authentication and Cloud Firestore provide account sign-in, favourites, activity history, the live apps catalogue and dynamic QR link data.
- Image, text, audio and PDF operations run in the browser. PDF processing loads PDF-Lib as a browser library when required.

The Flutter Admin application remains separate in `nexauren_admin/` and is not part of the public website build.

## Runtime API

The Worker runs before the asset layer and exposes:

- `GET /api/v1/health` — Worker runtime health and version.
- `GET /api/v1/tools/catalog` — active bilingual tool catalogue.
- `GET /api/v1/store/apps` — published app records from Firestore, filtered by the public `status == published` query.

Other requests are served through the `ASSETS` binding. Account and dynamic QR pages are marked non-cacheable. The browser app catalogue also subscribes to Firestore for live updates.

## Local development

Requires Node.js 24.12.0 or newer.

```sh
npm install
npm run check
npm run build
npm run verify:output
npm run dev
```

The build copies public assets, generates bilingual tool and category pages, prepares the active catalogue JSON for the Worker API, and writes the sitemap and robots file.

## Cloudflare Workers

In Workers Builds, configure:

- Root directory: repository root.
- Build command: `npm run build` (or `bun run build` when using Bun).
- Deploy command: `npx wrangler deploy`.
- Production branch: `main`.
- Node.js version: `24.12.0` or newer.

`wrangler.jsonc` declares `worker.js` as the Worker entry point and binds the generated `dist/` directory as `ASSETS`. The build must run before Wrangler deploys, otherwise the assets directory will not exist.

## Firebase

Firebase project: `nexauren-story-e8327`.

The website uses Firebase Authentication and Firestore from browser JavaScript, and the Worker uses the Firestore REST API only for the public published-apps query. Keep the Firestore and Storage security rules published in the Firebase Console. Never put service-account keys or Admin SDK credentials in browser or Worker code.

The following features depend on Firebase being enabled and the website domain being authorised in Firebase Authentication:

- Google and email/password sign-in.
- User profiles, favourites and activity history.
- Dynamic QR code ownership, editing and public link resolution.
- Live application catalogue.

The Firebase web API key is public client configuration, not a secret. Access control must remain enforced by Firebase Authentication and Firestore Rules.

## Public routes

- `/` and `/pt/` — visitor-first homepages.
- `/tools/` and `/pt/tools/` — bilingual tools directory.
- 83 dedicated tool pages in English and Portuguese.
- 11 category pages in both languages.
- `/apps/` and `/pt/apps/` — Android app catalogue.
- Individual app pages under `/apps/{slug}/` and `/pt/apps/{slug}/`.
- `/account/` and `/pt/account/` — Firebase account, favourites and recent activity.
- `/about/`, `/contact/`, `/privacy/`, `/terms/` in both languages.
- `/r/{id}` — dynamic QR resolver.

The blog remains on Nexauren News at https://www.nexaurenstory.com/.

## Build validation

`npm run check` validates the source catalogue, Worker entry point and the absence of Astro/React/Tailwind dependencies.

`npm run verify:output` checks the generated bilingual tool routes, categories, catalogue data, homepage structure and sitemap.
