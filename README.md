# Nexauren

A browser-first web platform for Nexauren online tools and Android products.

## Website stack

The website is built with **HTML, CSS and vanilla JavaScript**. It does not use Astro, React, TypeScript or Tailwind. There is no application server: Cloudflare Workers Static Assets serves the generated site from `dist/`.

Firebase Authentication and Cloud Firestore power account sign-in, favourites, activity history and dynamic QR links. Firebase is loaded as a browser JavaScript SDK. PDF processing uses PDF-Lib in the browser; image and audio tasks use browser APIs.

The Flutter Admin application remains separate in `nexauren_admin/` and is not part of the public website build.

## Local development

Requires Node.js 24.12.0 or newer.

```sh
npm install
npm run check
npm run build
npm run verify:output
npm run dev
```

The build copies the public HTML/CSS/JavaScript assets, generates the bilingual tools directory and category pages, creates dedicated pages for the active tool catalogue, and writes the sitemap and robots file.

## Cloudflare Workers

In Workers Builds, configure:

- Root directory: repository root.
- Build command: `npm run build` (or `bun run build` when using Bun).
- Deploy command: `npx wrangler deploy`.
- Production branch: `main`.
- Node.js version: `24.12.0` or newer.

The Worker configuration in `wrangler.jsonc` serves `./dist`. The build must run before Wrangler deploys, otherwise the assets directory will not exist.

## Firebase

Firebase project: `nexauren-story-e8327`.

The public website uses Firebase Authentication and Firestore from the browser. Keep the Firestore and Storage security rules published in the Firebase Console. Never put service-account keys or Admin SDK credentials in browser code.

The following features depend on Firebase being enabled and the website domain being authorised in Firebase Authentication:

- Google and email/password sign-in.
- User profiles, favourites and activity history.
- Dynamic QR code ownership, editing and public link resolution.
- Store catalogue availability information.

The website's browser Firebase configuration is public client configuration. Access control must remain enforced by Firebase Authentication and Firestore Rules.

## Public routes

- `/` and `/pt/` — visitor-first homepages.
- `/tools/` and `/pt/tools/` — bilingual tools directory.
- 83 dedicated tool pages in English and Portuguese.
- 11 category pages in both languages.
- `/apps/` and `/pt/apps/` — Android app catalogue.
- Individual app pages under `/apps/{slug}/` and `/pt/apps/{slug}/`.
- `/account/` — Firebase account, favourites and recent activity.
- `/about/`, `/contact/`, `/privacy/`, `/terms/`.
- `/r/{id}` — dynamic QR resolver.

The blog remains on Nexauren News at https://www.nexaurenstory.com/.

## Build validation

`npm run check` validates the source catalogue and confirms that the website has no Astro/React/Tailwind dependencies.

`npm run verify:output` checks the generated bilingual tool routes, categories, homepage structure and sitemap after the build.
