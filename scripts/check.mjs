import { access, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { renderSitePage } from "../worker/pages.js";
import { SEO_MAP } from "../worker/seo-map.js";

const pkg=JSON.parse(await readFile("package.json","utf8"));
if(pkg.dependencies&&Object.keys(pkg.dependencies).length)throw new Error("Unexpected website runtime dependencies.");
if(pkg.devDependencies&&Object.keys(pkg.devDependencies).some(x=>/astro|react|tailwind|typescript/i.test(x)))throw new Error("Astro, React, Tailwind or TypeScript remains in website dependencies.");
const wrangler=JSON.parse(await readFile("wrangler.jsonc","utf8"));
if(wrangler.main!=="./worker.js"||wrangler.assets?.binding!=="ASSETS"||wrangler.assets?.run_worker_first!==true)throw new Error("Cloudflare Worker runtime configuration is incomplete.");
if(wrangler.d1_databases?.length)throw new Error("The retired Discover database must not be bound to the live Worker.");
if(!wrangler.routes?.some(route=>route.pattern==="tools.nexaurenstory.com"&&route.custom_domain===true))throw new Error("The Tools custom domain is missing from Wrangler.");

const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
const translations=JSON.parse(await readFile("public/translations/en.json","utf8"));
if(active.tools.length!==83)throw new Error("Expected 83 active tools, found "+active.tools.length);
if(active.categories.length!==11)throw new Error("Expected 11 tool categories, found "+active.categories.length);
if(Object.keys(SEO_MAP.tools).length!==active.tools.length)throw new Error("SEO keyword map does not cover all active tools.");
if(Object.keys(SEO_MAP.categories).length!==active.categories.length)throw new Error("SEO keyword map does not cover all tool categories.");
for(const category of active.categories){
  const entry=SEO_MAP.categories[category.id];
  if(!entry)throw new Error("SEO keyword map is missing category "+category.id);
  for(const lang of ["en","pt"]){
    const localized=entry[lang];
    if(!localized?.primary||!Array.isArray(localized.secondary)||localized.secondary.length<3||!localized.title||!localized.h1||!localized.description||!localized.intro)throw new Error("Incomplete "+lang+" category SEO for "+category.id);
    if(localized.title.length>75||localized.description.length>160)throw new Error("Category SEO metadata is too long for "+category.id+" ("+lang+").");
  }
}
for(const tool of active.tools){
  const entry=SEO_MAP.tools[tool.id];
  if(!entry||entry.path!==tool.path||entry.category!==tool.category)throw new Error("SEO keyword map is missing or misaligned for "+tool.id);
  for(const lang of ["en","pt"]){
    const localized=entry[lang];
    if(!localized?.primary||!Array.isArray(localized.secondary)||localized.secondary.length<2||!localized.title||!localized.h1||!localized.description)throw new Error("Incomplete "+lang+" search intent metadata for "+tool.id);
    if(localized.title.length>75||localized.description.length>160)throw new Error("SEO metadata is too long for "+tool.id+" ("+lang+").");
  }
}
const priorityTools=active.tools.filter(tool=>Number.isInteger(Number(tool.priority))&&Number(tool.priority)>0).sort((a,b)=>Number(a.priority)-Number(b.priority));
if(priorityTools.length!==10||priorityTools.some((tool,index)=>Number(tool.priority)!==index+1))throw new Error("Exactly ten priority tools with unique ranks 1–10 are required.");
const ids=new Set(),paths=new Set();
for(const tool of active.tools){
  if(ids.has(tool.id))throw new Error("Duplicate tool id "+tool.id);
  if(paths.has(tool.path))throw new Error("Duplicate tool path "+tool.path);
  ids.add(tool.id);paths.add(tool.path);
  if(!tool.path.startsWith("/tools/"))throw new Error("Invalid tool path "+tool.path);
}
for(const file of ["worker/seo-map.js","public/index.html","public/pt/index.html","public/home-tools.js","public/home-redesign.css","public/qr-theme.css","public/site-static.css","public/site-enhancements.css","public/site-static.js","public/qr-tools.css","public/qr-tools.js","public/qr-dynamic.js","public/tools-engine.js","public/account.js","scripts/build.mjs","worker.js","worker/pages.js","wrangler.jsonc",".github/workflows/build.yml"])await readFile(file);
for(const dependency of ["esbuild","qrcode","jsqr","pdf-lib","pdfjs-dist"])if(!pkg.devDependencies?.[dependency])throw new Error("Missing browser engine dependency: "+dependency);

const worker=await readFile("worker.js","utf8");
if(worker.includes("handleDiscoverApi")||worker.includes("renderDiscoverPage")||worker.includes("DISCOVER_DB")||worker.includes("getPublishedApps"))throw new Error("Legacy Discover or app catalogue runtime is still imported.");
if(!worker.includes("retiredSectionResponse")||!worker.includes('normalized==="/discover"'))throw new Error("Old Discover URLs must return a retirement response.");
if(!worker.includes('normalized==="/apps"')||!worker.includes('"/tools/"'))throw new Error("Old app URLs must redirect to the online tools directory.");
if(!worker.includes('normalized==="/app-development"'))throw new Error("Old app-development URL redirect is missing.");
if(worker.includes("/api/v1/store/apps"))throw new Error("The old Android app catalogue API must be disabled.");
const workflow=await readFile(".github/workflows/build.yml","utf8");
if(workflow.includes("wrangler d1")||workflow.includes("Discover D1"))throw new Error("Production build still runs old Discover migrations.");
for(const file of [".github/workflows/discover-admin-android.yml",".github/workflows/discover-d1-migrations.yml"]){
  try{await access(file);throw new Error("Retired Discover workflow still exists: "+file);}
  catch(error){if(error.message.startsWith("Retired"))throw error;}
}

const pages=await readFile("worker/pages.js","utf8");
if(pages.includes('href="/apps/')||pages.includes('href="/app-development/'))throw new Error("Public navigation still links to old app pages.");
if(pages.includes("function appDirectory("))throw new Error("The old public app catalogue renderer remains.");
if(!pages.includes("function seoFor(")||!pages.includes("SEO_MAP.categories")||!pages.includes("tool-seo-content")||!pages.includes('name="twitter:card"')||!pages.includes('hreflang="x-default"'))throw new Error("Worker pages are missing English SEO or language metadata.");
if(pages.includes("Our Android apps are developed"))throw new Error("Public About copy still describes Android apps as the core platform.");

const home=await readFile("public/index.html","utf8");
const ptHome=await readFile("public/pt/index.html","utf8");
for(const [label,html,language] of [["English home",home,"en"],["Portuguese home",ptHome,"pt-PT"]]){
  if(!html.includes('href="/home-redesign.css"'))throw new Error(label+" is missing the redesigned homepage stylesheet.");
  if(language==="en"&&!html.includes('name="description" content="Use 83 free online tools'))throw new Error(label+" English SEO description is missing.");
  if(language==="pt-PT"&&!html.includes('name="description" content="Utiliza 83 ferramentas online grátis'))throw new Error(label+" Portuguese SEO description is missing.");
  if(!html.includes('class="nr-hero"'))throw new Error(label+" is missing the tools-first homepage hero.");
  if(!html.includes('data-home-tools')||!html.includes("/home-tools.js"))throw new Error(label+" is missing the data-driven Top 10.");
  if(!html.includes("nr-ecosystem")||!html.includes("discover.nexaurenstory.com")||!html.includes("www.nexaurenstory.com"))throw new Error(label+" is missing one or more ecosystem links.");
  if(html.includes("/apps/")||html.includes("/discover/"))throw new Error(label+" still contains legacy product links.");
}
if(!home.includes("<title>83 Free Online Tools for PDF, Images &amp; More | Nexauren</title>"))throw new Error("English homepage SEO title is missing.");
if(!ptHome.includes("<title>83 Ferramentas Online Grátis para PDF, Imagens e Mais | Nexauren</title>"))throw new Error("Portuguese homepage SEO title is missing.");
if(!ptHome.includes("83 ferramentas online grátis.")||!ptHome.includes("Para tarefas do dia a dia."))throw new Error("Portuguese homepage content must remain Portuguese.");
if(!home.includes("83 free online tools.")||!home.includes("For everyday tasks."))throw new Error("English homepage copy is incomplete.");
if(!home.includes("SearchAction")||!home.includes("search_term_string"))throw new Error("Homepage search structured data is missing.");

const homeCss=await readFile("public/home-redesign.css","utf8");
for(const token of ["--nr-bg:#060A1C","--nr-violet:#7043FF","--nr-cyan:#08D5EE","@media(max-width:760px)","prefers-reduced-motion"])if(!homeCss.includes(token))throw new Error("Homepage design token or responsive rule is missing: "+token);
const qrTheme=await readFile("public/qr-theme.css","utf8");
if(!qrTheme.includes("--brand-gradient:linear-gradient(108deg,#087FAE")||!qrTheme.includes(".nxq-panel"))throw new Error("QR tool theme is not aligned with the shared Nexauren palette.");
const build=await readFile("scripts/build.mjs","utf8");
for(const token of ['["apps","pt/apps","discover"]',"function applyStaticSeo(","applyStaticSeo(html,rel)","SEO_MAP.tools[slug]","const routePath=",'xmlns:xhtml="http://www.w3.org/1999/xhtml"',"qr-theme.css","Disallow: /api/"])if(!build.includes(token))throw new Error("Build is missing the new production cleanup or SEO rule: "+token);
if(build.includes('cp("data/discover"'))throw new Error("Build must not copy old Discover data.");
const rules=await readFile("firestore.rules","utf8");
if(!rules.includes("isVerifiedUser()"))throw new Error("Firestore account security rules must remain in place.");

const account=await readFile("public/account.js","utf8");
const dynamicQr=await readFile("public/qr-dynamic.js","utf8");
const qr=await readFile("public/qr-tools.js","utf8");
const engine=await readFile("public/tools-engine.js","utf8");
for(const item of ['url.pathname.startsWith("/__/auth/")','url.pathname.startsWith("/__/firebase/")'])if(!worker.includes(item))throw new Error("Firebase same-origin sign-in proxy is missing "+item);
if(!account.includes('authDomain: "nexaurenstory.com"'))throw new Error("Account authentication domain is incorrect.");
for(const item of ["ensureQrEngine","ensureQrScanner","/vendor/qrcode.min.js","/vendor/jsQR.js"])if(!qr.includes(item))throw new Error("Missing local QR engine loader: "+item);
if(!qr.includes("setActionsEnabled(true)")||!qr.includes("setActionsEnabled(false)"))throw new Error("QR actions are not linked to preview state.");
if(!dynamicQr.includes("downloadDataUrl(lastPng")&&!dynamicQr.includes("downloadDataUrl(image.src"))throw new Error("Dynamic QR download helper is missing.");
for(const item of ['if(id==="pdf-compressor")return compressPdf(files[0])',"async function compressPdf(file)",'if(id==="contrast-checker")','if(id==="image-watermark")'])if(!engine.includes(item))throw new Error("Missing online tool implementation: "+item);
for(const item of ["createImageBitmap(file)","URL.createObjectURL(file)","readImageDataUrl(file)","img.naturalWidth||img.width","release?.()"])if(!engine.includes(item))throw new Error("Mobile image decoding fallback is missing: "+item);
if(!engine.includes('uploadPanel.addEventListener("drop"')||!engine.includes("new DataTransfer()"))throw new Error("File upload drag-and-drop support is missing.");
const backslash=String.fromCharCode(92);
if(!engine.includes("/"+backslash+".pdf$/i.test(file.name)")||!engine.includes("/"+backslash+".(wav|mp3|m4a|ogg|aac|flac|opus)$/i.test(file.name)"))throw new Error("PDF/audio extension matching in drag-and-drop is broken.");
if(!engine.includes("file.name.replace(")||!engine.includes("-compressed.pdf"))throw new Error("PDF output filename extension handling is broken.");

const toolPage=id=>{const tool=active.tools.find(item=>item.id===id);if(!tool)throw new Error("Unknown test tool: "+id);return renderSitePage(tool.path,"en",active,translations);};
const contrast=toolPage("contrast-checker");
if(!contrast.includes('type="color"')||contrast.includes("data-main-input"))throw new Error("Contrast checker should expose its two colour controls.");
const compressor=toolPage("image-compressor");
for(const item of ['data-param="b"','data-param="c"','data-format'])if(!compressor.includes(item))throw new Error("Image compressor is missing "+item);
const splitter=toolPage("pdf-splitter");
for(const item of ['value="all"','value="even"','value="odd"','value="first"','value="last"'])if(!splitter.includes(item))throw new Error("PDF splitter shortcut is missing "+item);
const unit=toolPage("unit-converter");
if(!unit.includes('data-param="b"')||!unit.includes("Kilometres → Miles"))throw new Error("Unit converter controls are missing.");

for(const [path,lang] of [["/tools","en"],["/pt/tools","pt"],["/account","en"],["/pt/account","pt"],["/about","en"],["/pt/about","pt"],["/faq","en"],["/pt/faq","pt"],["/story","en"],["/pt/story","pt"],["/privacy","en"],["/pt/privacy","pt"],["/cookies","en"],["/pt/cookies","pt"],["/terms","en"],["/pt/terms","pt"],["/legal-notice","en"],["/pt/legal-notice","pt"],["/contact","en"],["/pt/contact","pt"]]){
  const html=renderSitePage(path,lang,active,translations);
  if(typeof html!=="string"||!html.includes("<!doctype html>"))throw new Error("Worker page failed to render: "+path);
  const title=html.split("<title>")[1]?.split("</title>")[0]||"";

  if(!html.includes('property="og:title"')||!html.includes('application/ld+json'))throw new Error("Social metadata or structured data is missing on "+path);
}
const ptDirectory=renderSitePage("/pt/tools","pt",active,translations);
if(!ptDirectory.includes("<title>Ferramentas online grátis para PDF, imagens, QR Codes e mais | Nexauren</title>"))throw new Error("Portuguese directory SEO title is missing.");
const ptTool=renderSitePage("/pt/tools/image-resizer","pt",active,translations);
if(!ptTool.includes("<title>"+SEO_MAP.tools["image-resizer"].pt.title+"</title>"))throw new Error("Portuguese tool SEO title is missing.");
if(!ptTool.includes("<h1>"+SEO_MAP.tools["image-resizer"].pt.h1+"</h1>")||!ptTool.includes('class="tool-seo-content"'))throw new Error("Portuguese tool page is missing its search-intent H1 or useful guide content.");
const audioPage=renderSitePage("/tools/audio-cutter","en",active,translations);
if(!audioPage.includes("<title>"+SEO_MAP.tools["audio-cutter"].en.title+"</title>")||!audioPage.includes("<h1>"+SEO_MAP.tools["audio-cutter"].en.h1+"</h1>"))throw new Error("English audio page is not aligned with its search-intent map.");
const categoryAudio=renderSitePage("/pt/tools/audio","pt",active,translations);
if(!categoryAudio.includes("<h1>"+SEO_MAP.categories.audio.pt.h1+"</h1>")||!categoryAudio.includes('class="category-seo-content"'))throw new Error("Portuguese audio category is missing its search-intent content.");


for(const category of active.categories)for(const [path,lang] of [["/tools/"+category.id,"en"],["/pt/tools/"+category.id,"pt"]]){
  if(!renderSitePage(path,lang,active,translations))throw new Error("Category route failed: "+path);
}
const specialist=new Set(["dynamic-qr-code-generator-free","qr-code-generator","qr-code-scanner","uid-generator","wifi-qr-code-generator"]);
for(const tool of active.tools){
  const en=renderSitePage(tool.path,"en",active,translations),pt=renderSitePage("/pt"+tool.path,"pt",active,translations);
  if(specialist.has(tool.id)){if(en!==null||pt!==null)throw new Error("Specialist QR page should use authored HTML: "+tool.id);}
  else if(!en||!pt)throw new Error("Tool page did not render in both languages: "+tool.id);
}
for(const file of ["worker.js","worker/pages.js","scripts/build.mjs","scripts/check.mjs","scripts/verify-output.mjs","public/account.js","public/qr-dynamic.js","public/qr-tools.js","public/site-static.js","public/tools-engine.js"]){
  const result=spawnSync(process.execPath,["--check",file],{encoding:"utf8"});
  if(result.status!==0)throw new Error("JavaScript syntax check failed for "+file+"\\n"+(result.stderr||result.stdout||""));
}
console.log("Source check passed: 83 tools, 11 categories, 176 localized keyword targets, page-specific SEO, bilingual routes and existing tool engines.");
