import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { renderSitePage } from "../worker/pages.js";

const pkg=JSON.parse(await readFile("package.json","utf8"));
if(pkg.dependencies&&Object.keys(pkg.dependencies).length)throw new Error("Unexpected website runtime dependencies.");
if(pkg.devDependencies&&Object.keys(pkg.devDependencies).some(x=>/astro|react|tailwind|typescript/i.test(x)))throw new Error("Astro, React, Tailwind or TypeScript remains in website dependencies.");
const wrangler=JSON.parse(await readFile("wrangler.jsonc","utf8"));
if(wrangler.main!=="./worker.js"||wrangler.assets?.binding!=="ASSETS"||wrangler.assets?.run_worker_first!==true)throw new Error("Cloudflare Worker runtime configuration is incomplete.");

const discoverBinding=wrangler.d1_databases?.find(db=>db.binding==="DISCOVER_DB"&&db.database_name==="nexauren-discover"&&db.database_id==="0f463701-ec25-4415-87f2-f575bedf73d7");
if(!discoverBinding||discoverBinding.migrations_dir!=="migrations/discover")throw new Error("Nexauren Discover D1 binding or migration directory is incomplete.");
const discoverSql=await readFile("migrations/discover/0001_initial_discover_schema.sql","utf8");
const discoverReviewsMigration=await readFile("migrations/discover/0007_discovery_reviews.sql","utf8");
const discoverMediaExpansion=await readFile("migrations/discover/0008_media_policy_expand.sql","utf8");
const discoverCategories=JSON.parse(await readFile("data/discover/categories.json","utf8"));
const discoverForms=JSON.parse(await readFile("data/discover/form-schemas.json","utf8"));
const discoverMediaPolicy=JSON.parse(await readFile("data/discover/media-policy.json","utf8"));
for(const table of ["discover_users","creator_profiles","discover_categories","discoveries","discovery_categories","discover_tags","discovery_tags","discovery_links","discovery_media","discovery_revisions","moderation_events","admin_memberships","admin_audit_log","content_reports","rights_requests","discovery_favorites","creator_follows","creator_notifications","discovery_daily_metrics"]){
 if(!discoverSql.includes("CREATE TABLE IF NOT EXISTS "+table))throw new Error("Discover migration is missing table "+table);
}
if(discoverCategories.version!==1||discoverCategories.categories.length!==8)throw new Error("Discover must define the eight initial bilingual categories.");
for(const category of discoverCategories.categories)if(!category.name?.en||!category.name?.pt||!category.id)throw new Error("Discover category is missing a bilingual name or id.");
for(const type of ["software","website","physical_product","digital_product","music_audio","book_writing","video_film","business_service","education_project","game","art_design","other"]){
 if(!discoverForms.types?.[type])throw new Error("Discover submission form is missing type "+type);
}
if(discoverForms.version!==1||!Array.isArray(discoverForms.shared)||!discoverForms.shared.some(field=>field.key==="creator_rights_confirmation")||!discoverForms.shared.some(field=>field.key==="primary_action_label"))throw new Error("Discover shared fields, editable action text or rights confirmation are incomplete.");
if(!discoverReviewsMigration.includes("CREATE TABLE IF NOT EXISTS discovery_reviews")||!discoverReviewsMigration.includes("UNIQUE(discovery_id,user_id)")||!discoverReviewsMigration.includes("rating BETWEEN 1 AND 5"))throw new Error("Discover ratings and reviews migration is incomplete.");
if(discoverMediaPolicy.storage!=="imagekit"||discoverMediaPolicy.limits?.creatorAvatarBytes!==2097152||discoverMediaPolicy.limits?.listingImageBytes!==5242880||discoverMediaPolicy.limits?.listingImageCount!==8)throw new Error("Discover image upload policy must enforce a 2 MiB avatar, 5 MiB listing images and eight images per discovery.");
const discoverMediaMigration=await readFile("migrations/discover/0006_imagekit_media_limits.sql","utf8");
if(!discoverMediaMigration.includes("'$.avatar_max_bytes', 1048576")||!discoverMediaMigration.includes("'$.image_max_bytes', 1048576")||!discoverMediaMigration.includes("'$.max_discovery_images', 3"))throw new Error("Discover historical media-policy migration is incomplete.");
if(!discoverMediaExpansion.includes("'$.avatar_max_bytes', 2097152")||!discoverMediaExpansion.includes("'$.image_max_bytes', 5242880")||!discoverMediaExpansion.includes("'$.max_discovery_images', 8"))throw new Error("Discover media-policy expansion migration is incomplete.");
const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
const translations=JSON.parse(await readFile("public/translations/en.json","utf8"));
if(active.tools.length!==83)throw new Error("Expected 83 active tools, found "+active.tools.length);
const ids=new Set();
for(const tool of active.tools){if(ids.has(tool.id))throw new Error("Duplicate tool id "+tool.id);ids.add(tool.id);if(!tool.path.startsWith("/tools/"))throw new Error("Invalid tool path "+tool.path);}
for(const path of ["public/index.html","public/pt/index.html","public/site-static.css","public/site-enhancements.css","public/site-static.js","public/tools-engine.js","public/account.js","public/store-catalog.js","scripts/build.mjs","worker.js","worker/pages.js","worker/discover/auth.js","worker/discover/api.js","worker/discover/uploads.js","worker/discover/pages.js","wrangler.jsonc"])await readFile(path);
for(const dependency of ["esbuild","qrcode","jsqr","pdf-lib","pdfjs-dist"])if(!pkg.devDependencies?.[dependency])throw new Error("Missing local browser engine dependency: "+dependency);
const discoverUploadUi=await readFile("public/discover/discover.js","utf8");
const discoverUploadServer=await readFile("worker/discover/uploads.js","utf8");
const discoverMediaApi=await readFile("worker/discover/api.js","utf8");
if(!discoverUploadUi.includes('form.append("checks", \'"file.size" <= \'+authData.uploadContext.maxBytes);'))throw new Error("ImageKit upload checks syntax is invalid.");
if(!discoverUploadUi.includes('const maxBytes=(purpose==="avatar"?2:5)*1024*1024;')||!discoverUploadUi.includes("file.size>maxBytes")||!discoverUploadUi.includes("Math.max(0,8-(currentDiscovery.media||[]).length)"))throw new Error("Discover upload UI does not enforce the 2 MiB avatar, 5 MiB image and eight-image limits.");
if(!discoverUploadServer.includes("async function getMediaPolicy(db)")||!discoverUploadServer.includes("settings.avatar_max_bytes")||!discoverUploadServer.includes("settings.image_max_bytes")||!discoverUploadServer.includes("settings.max_discovery_images")||!discoverUploadServer.includes("mediaPolicy.maxDiscoveryImages"))throw new Error("Discover ImageKit upload API is not enforcing the D1 media policy.");
if(!discoverMediaApi.includes("if (input.length > 8)")||!discoverMediaApi.includes("> 8) fail(422, \"too_many_images\""))throw new Error("Discover external media API does not enforce eight total images.");
const accountSource=await readFile("public/account.js","utf8");
const dynamicQrSource=await readFile("public/qr-dynamic.js","utf8");
const qrToolsSource=await readFile("public/qr-tools.js","utf8");
const engineSource=await readFile("public/tools-engine.js","utf8");
const buildSource=await readFile("scripts/build.mjs","utf8");
const workerSource=await readFile("worker.js","utf8");
const discoverAssetRoute=workerSource.indexOf('if(normalized==="/discover/discover.css"||normalized==="/discover/discover.js"||normalized==="/discover/hero-creator.webp")');
const discoverPageRoute=workerSource.indexOf('if(normalized==="/discover"||normalized.startsWith("/discover/")');
if(discoverAssetRoute<0||discoverPageRoute<0||discoverAssetRoute>discoverPageRoute)throw new Error("Discover CSS, JS and hero artwork must be routed to ASSETS before the dynamic Discover page handler.");
if(!workerSource.includes('normalized==="/discover/hero-creator.webp"'))throw new Error("Discover hero artwork is not exposed as a static asset.");
const pagesSource=await readFile("worker/pages.js","utf8");
const qrDynamicSource=await readFile("public/qr-dynamic.js","utf8");
const appsSource=await readFile("public/apps.js","utf8");
const rulesSource=await readFile("firestore.rules","utf8");
for(const feature of ["linkWithPopup","linkWithRedirect","Connect Google","indexedDBLocalPersistence","sendEmailVerification","renderVerificationRequired","needsEmailVerification","getIdToken"])if(!accountSource.includes(feature))throw new Error("Missing Google account linking feature: "+feature);
for(const source of [accountSource,qrDynamicSource,appsSource])if(!source.includes('authDomain: "nexaurenstory.com"'))throw new Error("A Firebase web app is still using the default cross-origin auth domain.");
for(const feature of ['url.pathname.startsWith("/__/auth/")','url.pathname.startsWith("/__/firebase/")','FIREBASE_PROJECT+".firebaseapp.com"'])if(!workerSource.includes(feature))throw new Error("Missing same-origin Firebase Auth proxy feature: "+feature);
if(!workerSource.includes('redirect:"manual"'))throw new Error("Firebase Auth proxy must preserve upstream redirect responses.");
if(!rulesSource.includes("request.auth.token.email_verified == true")||!rulesSource.includes("isVerifiedUser()"))throw new Error("Firestore rules do not require verified email for private account data.");
if(!pagesSource.includes("pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"))throw new Error("Worker-rendered pages are missing the AdSense site code.");
if(!buildSource.includes("pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"))throw new Error("Static pages are missing the AdSense site code injection.");
for(const feature of ["indexedDBLocalPersistence","browserLocalPersistence","getApps()","getRedirectResult","auth/account-exists-with-different-credential"])if(!dynamicQrSource.includes(feature))throw new Error("Missing dynamic QR authentication feature: "+feature);
for(const feature of ["ensureQrEngine","ensureQrScanner","/vendor/qrcode.min.js","/vendor/jsQR.js"])if(!qrToolsSource.includes(feature))throw new Error("Missing local QR engine loader: "+feature);
if(!qrToolsSource.includes("setActionsEnabled(true)")||!qrToolsSource.includes("setActionsEnabled(false)"))throw new Error("QR generator download and copy actions are not enabled/cleared with the preview state.");
if(!qrToolsSource.includes("downloadBlob(dataUrlToBlob(image.src)")||!qrToolsSource.includes("setActionsEnabled(true)"))throw new Error("Static QR PNG export is not using the mobile-safe download helper.");
if(!qrDynamicSource.includes("downloadDataUrl(lastPng")||!qrDynamicSource.includes("downloadDataUrl(image.src"))throw new Error("Dynamic QR downloads are not using the shared safe export path.");
if(!engineSource.includes('if(id==="contrast-checker")')||!engineSource.includes('rgbChannels(param("b"))'))throw new Error("Contrast checker does not read both colour controls.");
if(!engineSource.includes('shortcut==="even"')||!engineSource.includes('shortcut==="odd"')||!engineSource.includes('shortcut==="last"'))throw new Error("PDF splitter shortcuts are not implemented.");
if(!engineSource.includes('id==="image-compressor"')||!engineSource.includes('id==="image-watermark"'))throw new Error("Image compressor or watermark processing is missing.");
if(!engineSource.includes("document.execCommand(\"copy\")"))throw new Error("Text result copy fallback is missing.");
if(!engineSource.includes('uploadPanel.addEventListener("drop"')||!engineSource.includes('new DataTransfer()'))throw new Error("File upload panels are missing drag-and-drop support.");
const uploadStyles=await readFile("public/site-static.css","utf8");
if(!uploadStyles.includes(".upload-panel.is-dragging"))throw new Error("File upload panels are missing drag-over feedback.");

const generatedTool=(id)=>{const tool=active.tools.find(item=>item.id===id);if(!tool)throw new Error("Unknown test tool: "+id);return renderSitePage(tool.path,"en",active,translations);};
const contrastPage=generatedTool("contrast-checker");
if(!contrastPage.includes('type="color"')||contrastPage.includes("data-main-input"))throw new Error("Contrast checker should expose two colour inputs instead of a text area.");
const cropPage=generatedTool("image-cropper");
if(!cropPage.includes('data-param="c"')||!cropPage.includes('data-format'))throw new Error("Image cropper is missing aspect-ratio or export-format controls.");
const compressorPage=generatedTool("image-compressor");
if(!compressorPage.includes('data-param="b"')||!compressorPage.includes('data-param="c"')||!compressorPage.includes('data-format'))throw new Error("Image compressor is missing dimensions or output-format controls.");
const watermarkPage=generatedTool("image-watermark");
for(const key of ["a","b","c","d","e"])if(!watermarkPage.includes('data-param="'+key+'"'))throw new Error("Image watermark is missing the "+key+" control.");
if(!watermarkPage.includes('data-format'))throw new Error("Image watermark is missing output-format control.");
const pdfSplitterPage=generatedTool("pdf-splitter");
for(const shortcut of ['value="all"','value="even"','value="odd"','value="first"','value="last"'])if(!pdfSplitterPage.includes(shortcut))throw new Error("PDF splitter is missing shortcut "+shortcut+".");
const replacePage=generatedTool("text-find-replace");
for(const key of ["c","d","e"])if(!replacePage.includes('data-param="'+key+'" type="checkbox"'))throw new Error("Find and replace is missing option "+key+".");
const unitPage=generatedTool("unit-converter");
if(!unitPage.includes('data-param="b"')||!unitPage.includes("Kilometres → Miles"))throw new Error("Unit converter is missing its supported conversion selector.");
const datePage=generatedTool("date-difference");
if(!datePage.includes('data-param="a" type="date"')||!datePage.includes('data-param="b" type="date"'))throw new Error("Date difference is missing its two date inputs.");
const resizePage=generatedTool("image-resizer");
if(!resizePage.includes('data-param="a"')||!resizePage.includes('data-param="b"')||!resizePage.includes('data-param="c"')||!resizePage.includes('data-format'))throw new Error("Image resizer is missing dimension, quality or format controls.");
const rotatePage=generatedTool("pdf-rotator");
for(const angle of ['value="90"','value="180"','value="270"'])if(!rotatePage.includes(angle))throw new Error("PDF rotator is missing angle "+angle+".");
if(!rotatePage.includes('data-param="b"'))throw new Error("PDF rotator is missing its page-range control.");
const pdfInfoPage=generatedTool("pdf-info");
if(!pdfInfoPage.includes('data-report-format')||!engineSource.includes('text/csv;charset=utf-8')||!engineSource.includes('application/json;charset=utf-8'))throw new Error("PDF information reports are missing JSON/CSV export.");
if(!engineSource.includes('Calendar months:'))throw new Error("Date difference is missing calendar-month output.");


if(!engineSource.includes('if(id==="pdf-compressor")return compressPdf(files[0])'))throw new Error("PDF compressor is listed without an implementation.");
if(!engineSource.includes("async function compressPdf(file)"))throw new Error("PDF compression routine is missing.");
for(const dependency of ["qrcode/lib/browser.js","jsqr/dist/jsQR.js","pdf-lib/dist/pdf-lib.min.js","pdfjs-dist/build/pdf.mjs","pdfjs-dist/build/pdf.worker.mjs"])if(!buildSource.includes("node_modules/"+dependency))throw new Error("Browser vendor dependency is not copied by the build: "+dependency);

const javascriptFiles=["public/discover/discover.js","public/account.js","public/qr-dynamic.js","public/qr-tools.js","public/site-static.js","public/tools-engine.js","public/store-catalog.js","worker.js","worker/pages.js","worker/discover/auth.js","worker/discover/api.js","worker/discover/uploads.js","worker/discover/pages.js","scripts/build.mjs"];
for(const path of javascriptFiles){
 const check=spawnSync(process.execPath,["--check",path],{encoding:"utf8"});
 if(check.status!==0)throw new Error("JavaScript syntax check failed for "+path+"\\n"+(check.stderr||check.stdout||""));
}
const accountStyles=await readFile("public/site-enhancements.css","utf8");
for(const feature of [".auth-layout",".auth-showcase",".auth-submit",".verification-card",".info-section",".faq-item",".request-panel",".story-founder-card",".story-chapter",".service-quick-actions",".service-value-grid",".service-share"])if(!accountStyles.includes(feature))throw new Error("Missing account UI style: "+feature);
for(const [path,lang] of [["/tools","en"],["/pt/tools","pt"],["/apps","en"],["/pt/apps","pt"],["/account","en"],["/pt/account","pt"],["/about","en"],["/pt/about","pt"],["/faq","en"],["/pt/faq","pt"],["/story","en"],["/pt/story","pt"],["/privacy","en"],["/pt/privacy","pt"],["/cookies","en"],["/pt/cookies","pt"],["/terms","en"],["/pt/terms","pt"],["/app-development","en"],["/pt/app-development","pt"],["/legal-notice","en"],["/pt/legal-notice","pt"],["/contact","en"],["/pt/contact","pt"]]){
 const html=renderSitePage(path,lang,active,translations);
 if(typeof html!=="string"||!html.includes("<!doctype html>"))throw new Error("Worker page renderer failed for "+path);
}
for(const privateDetail of ["15 anos","15 years old","15-year-old","Quinze anos","Fifteen years old"])if(pagesSource.toLowerCase().includes(privateDetail.toLowerCase()))throw new Error("Public pages still expose a creator age detail: "+privateDetail);
if(!pagesSource.includes('name="twitter:card"')||!pagesSource.includes('hreflang="x-default"'))throw new Error("Worker pages are missing social or language SEO metadata.");
const discoverShellSource=await readFile("worker/discover/pages.js","utf8");
const discoverClientSource=await readFile("public/discover/discover.js","utf8");
const discoverStyleSource=await readFile("public/discover/discover.css","utf8");
const discoverSocialCover=await readFile("public/discover-social.svg","utf8");
for(const feature of ['property="og:image"','property="og:image:secure_url"','name="twitter:title"','name="twitter:image:alt"'])if(!discoverShellSource.includes(feature))throw new Error("Discover pages are missing social preview metadata: "+feature);
for(const feature of ['discover-share-preview','discover-link-preview','navigator.share','clipboard.writeText'])if(!discoverClientSource.includes(feature))throw new Error("Discover is missing share or link preview functionality: "+feature);
for(const feature of ['.discover-share-preview','.discover-link-preview',':focus-visible'])if(!discoverStyleSource.includes(feature))throw new Error("Discover preview UI is missing visual or accessibility styles: "+feature);
if(!discoverSocialCover.includes('width="1200"')||!discoverSocialCover.includes('height="630"'))throw new Error("Discover social fallback image must be 1200 by 630.");

for(const [path,lang] of [["/app-development","en"],["/pt/app-development","pt"]]){
 const html=renderSitePage(path,lang,active,translations);
 for(const feature of ['application/ld+json','FAQPage','id="project-enquiry"','data-share-copy','wa.me','facebook.com/sharer'])if(!html.includes(feature))throw new Error("App development page is missing SEO or engagement feature "+feature+" for "+path);
}
const storyPt=renderSitePage("/pt/story","pt",active,translations);
if(!storyPt.includes("story-founder-card")||storyPt.includes("15 anos")||storyPt.includes("Quinze anos"))throw new Error("Founder story should not disclose a personal age.");
const homePt=await readFile("public/pt/index.html","utf8");
if(!homePt.includes("receber uma proposta escrita")||homePt.includes("representante legal"))throw new Error("Portuguese home service CTA is not customer-focused.");
for(const cat of active.categories)for(const [path,lang] of [["/tools/"+cat.id,"en"],["/pt/tools/"+cat.id,"pt"]]){
 if(!renderSitePage(path,lang,active,translations))throw new Error("Worker category route failed: "+path);
}
const authored=new Set(["dynamic-qr-code-generator-free","qr-code-generator","qr-code-scanner","uid-generator","wifi-qr-code-generator"]);
for(const tool of active.tools){
 const en=renderSitePage(tool.path,"en",active,translations);
 const pt=renderSitePage("/pt"+tool.path,"pt",active,translations);
 if(authored.has(tool.id)){if(en!==null||pt!==null)throw new Error("Authored specialist tool should use its custom HTML page: "+tool.id);}
 else if(!en||!pt)throw new Error("Worker did not render generic tool in both languages: "+tool.id);
}
const discoverLanguageOptions=["en","pt","es","fr","de","sw","ar","hi","zh","ja"];
if(!discoverLanguageOptions.every(code=>discoverShellSource.includes('value="'+code+'"')))throw new Error("Discover must offer ten selectable languages.");
for(const feature of ["discover-language-select","data-discover-label","Search projects, creators, categories"])if(!discoverShellSource.includes(feature))throw new Error("Discover language selector or translated shell is missing "+feature);
for(const feature of ['path==="/me/analytics"',"favoriteMatch=path.match","discovery_favorites","favorites_count","recent_views","recent_clicks"])if(!discoverMediaApi.includes(feature))throw new Error("Discover creator analytics or favourites are missing "+feature);
for(const feature of ["data-discovery-favorite","inspectCreatorImage","image-compressor","image-cropper","image-convert","image-info","creatorAnalyticsHtml","discover-analytics-chart","discover-creator-tools"])if(!discoverClientSource.includes(feature))throw new Error("Discover creator functionality is missing "+feature);
for(const feature of ["discover-top-search","discover-app-frame","discover-side-rail","discover-header-create","discover-global-search"])if(!discoverShellSource.includes(feature))throw new Error("Discover premium shared shell is missing "+feature);
for(const feature of ["discover-hero-banner","discover-home-layout","discover-home-aside","home-featured","home-creators","discover-aside-community"])if(!discoverClientSource.includes(feature))throw new Error("Discover premium home experience is missing "+feature);
for(const feature of ["discover-top-search","discover-home-layout","discover-hero-banner","discover-side-rail","@media(max-width:620px)","safe-area-inset-bottom"])if(!discoverStyleSource.includes(feature))throw new Error("Discover responsive visual system is missing "+feature);
if(!discoverClientSource.includes('event.key.toLowerCase()==="k"'))throw new Error("Discover global search keyboard shortcut is missing.");
if(!discoverClientSource.includes("data-dismiss-recommendation")||!discoverMediaApi.includes("/me/recommendation-feedback"))throw new Error("Discover recommendation feedback controls are missing.");
if(!discoverClientSource.includes("hero-creator.svg"))throw new Error("Discover creator hero image is missing.");

if(discoverShellSource.includes("\\${"))throw new Error("Discover shell contains unrendered template expressions.");
const sharedBrandCss=await readFile("public/site-enhancements.css","utf8");
for(const token of ["--brand-gradient:linear-gradient(108deg,#087FAE","#060A1C","NEXAUREN — unified cosmic brand system"])if(!sharedBrandCss.includes(token))throw new Error("Shared Nexauren cosmic brand system is missing "+token);

if(discoverClientSource.includes("showNetworkMessageText("))throw new Error("Discover references an undefined notification helper.");

const discoverHeroArtwork=await readFile("public/discover/hero-artwork.svg","utf8");
if(discoverHeroArtwork.length<1000||!discoverHeroArtwork.includes("data:image/webp;base64,")||!discoverStyleSource.includes('url("/discover/hero-artwork.svg")'))throw new Error("Discover hero artwork is missing or not used by the banner.");
if(!discoverClientSource.includes("File meets the technical requirements")||!discoverClientSource.includes("Content is reviewed separately after submission"))throw new Error("Discover image advisor must explain technical checks and separate content moderation.");
if(!discoverMediaApi.includes("date('now','-29 days')")||discoverMediaApi.includes("date('now','-13 days')"))throw new Error("Discover creator analytics chart must query the full 30-day range.");


console.log("Source check passed: 83 tools, 11 legacy tool categories, Discover D1 binding, 8 bilingual categories, 12 guided forms and no Astro/React/Tailwind website dependencies.");
