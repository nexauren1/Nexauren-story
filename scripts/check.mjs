import { access, readFile } from "node:fs/promises";
import { transform } from "esbuild";
import { spawnSync } from "node:child_process";
import { renderSitePage } from "../worker/pages.js";
import { SEO_MAP } from "../worker/seo-all.js";

const read=path=>readFile(path,"utf8");
const exists=async path=>{try{await access(path);return true;}catch{return false;}};

const pkg=JSON.parse(await read("package.json"));
const wrangler=JSON.parse(await read("wrangler.jsonc"));
const active=JSON.parse(await read("data/activeTools.json"));
const translations={
 en:JSON.parse(await read("public/translations/en.json")),
 es:JSON.parse(await read("public/translations/es.json")),
 fr:JSON.parse(await read("public/translations/fr.json")),
 de:JSON.parse(await read("public/translations/de.json"))
};
const errors=[];
const fail=message=>errors.push(message);
const htmlEscape=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));

if(pkg.dependencies&&Object.keys(pkg.dependencies).length)fail("Unexpected production npm dependencies.");
for(const name of ["@jsquash/jpeg","@jsquash/webp","@jsquash/oxipng","@jsquash/resize","@jsquash/avif","@discourse/heic","@jsquash/png","jszip","wasm-feature-detect","pdf-lib","pdfjs-dist","qrcode","jsqr","esbuild"]){
 if(!pkg.devDependencies?.[name])fail("Missing browser engine dependency: "+name);
}
if(wrangler.main!=="./worker.js"||wrangler.assets?.binding!=="ASSETS"||wrangler.assets?.run_worker_first!==true)fail("Cloudflare Worker asset configuration is incomplete.");
if(wrangler.d1_databases?.length)fail("The retired Discover database must not be bound to Nexauren Tools.");
if(!wrangler.routes?.some(route=>route.pattern==="tools.nexaurenstory.com"&&route.custom_domain===true))fail("The Tools custom domain is missing.");

if(active.tools.length!==107)fail("The active catalogue must contain exactly 107 tools.");
if(active.categories.length!==11)fail("The active catalogue must contain exactly 11 categories.");
if(Object.keys(SEO_MAP.tools).length!==107)fail("The multilingual SEO map must cover exactly 107 tools.");
if(Object.keys(SEO_MAP.categories).length!==11)fail("The multilingual SEO map must cover exactly 11 categories.");

const ids=new Set(),paths=new Set();
for(const tool of active.tools){
 if(ids.has(tool.id))fail("Duplicate tool id: "+tool.id);
 if(paths.has(tool.path))fail("Duplicate tool path: "+tool.path);
 ids.add(tool.id);paths.add(tool.path);
 if(!tool.path.startsWith("/tools/"))fail("Invalid tool route: "+tool.path);
 if(!tool.name||!tool.name_en||!tool.description||!tool.description_en)fail("Missing bilingual copy: "+tool.id);
 const mapped=SEO_MAP.tools[tool.id];
 if(!mapped||mapped.path!==tool.path||mapped.category!==tool.category)fail("SEO route is missing or mismatched: "+tool.id);
 for(const locale of ["en","pt","es","fr","de"]){
  const item=mapped?.[locale];
  if(!item?.primary||!Array.isArray(item.secondary)||item.secondary.length<2||!item.title||!item.h1||!item.description)fail("Incomplete "+locale+" SEO for "+tool.id);
  if(item?.title?.length>60)fail("SEO title exceeds 60 characters: "+tool.id+" ("+locale+").");
  if(item?.description?.length<70||item?.description?.length>160)fail("SEO description must be 70–160 characters: "+tool.id+" ("+locale+").");
  if((item?.title?.match(/\s\| Nexauren/g)||[]).length!==1)fail("SEO title must contain one Nexauren suffix: "+tool.id+" ("+locale+").");
 }
}
for(const category of active.categories){
 const entry=SEO_MAP.categories[category.id];
 if(!entry)fail("Missing category SEO: "+category.id);
 for(const locale of ["en","pt","es","fr","de"]){
  const item=entry?.[locale];
  if(!item?.primary||!Array.isArray(item.secondary)||item.secondary.length<2||!item.title||!item.h1||!item.description)fail("Incomplete category SEO for "+category.id+" ("+locale+").");
  if(item?.title?.length>60)fail("Category SEO title exceeds 60 characters: "+category.id+" ("+locale+").");
  if(item?.description?.length<70||item?.description?.length>160)fail("Category SEO description must be 70–160 characters: "+category.id+" ("+locale+").");
 }
}
for(const locale of ["es","fr","de"]){
 const dict=translations[locale];
 for(const tool of active.tools){
  if(!dict[tool.name]||!dict[tool.description])fail("Missing "+locale+" tool name or description: "+tool.id);
 }
 for(const category of active.categories){
  if(!dict[category.name]||!dict[category.description])fail("Missing "+locale+" category name or description: "+category.id);
 }
 if(!SEO_MAP.directories?.[locale]?.title||!SEO_MAP.directories?.[locale]?.description)fail("Missing "+locale+" directory SEO metadata.");
 for(const key of ["NEXAUREN / TOOL DIRECTORY","Find the right tool.","Get straight to the task.","Search for what you need to do or choose a category. Every tool has its own page and works directly in your browser.","What do you need to do? e.g. compress a PDF, create a QR code…","Start with the essentials","Quick access to frequently used tools.","BROWSE BY CATEGORY","Choose an area","Open a category to see only the tools that belong there.","On-device processing"])if(!dict[key])fail("Missing "+locale+" catalogue interface translation: "+key);
}
const priorities=active.tools.filter(tool=>Number(tool.priority)>0).sort((a,b)=>Number(a.priority)-Number(b.priority));
if(priorities.length!==10||priorities.some((tool,index)=>Number(tool.priority)!==index+1))fail("The homepage requires exactly ten ranked priority tools.");

const enHome=await read("public/index.html");
const ptHome=await read("public/pt/index.html");
for(const [label,html,lang] of [["English homepage",enHome,"en"],["Portuguese homepage",ptHome,"pt-PT"]]){
 if(!html.includes('href="/studio.css"'))fail(label+" does not use the new Studio theme.");
 if(html.includes("site-static.css")||html.includes("site-enhancements.css")||html.includes("home-redesign.css"))fail(label+" still references the old visual system.");
 if(!html.includes("107 "))fail(label+" does not advertise the 107-tool catalogue.");
 if(html.includes("discover.nexaurenstory.com")&&!/Discover\s*\((?:paused|em pausa)\)/i.test(html))fail(label+" must label Discover as paused while the site is suspended.");
 if(!html.includes('lang="'+lang+'"'))fail(label+" has an incorrect language declaration.");
 if(!html.includes('data-language-switch'))fail(label+" is missing the visible language selector.");
 for(const choice of ['value="en"','value="pt"','value="es"','value="fr"','value="de"'])if(!html.includes(choice))fail(label+" is missing language option "+choice+".");
 if(!html.includes('rel="alternate" hreflang="en"')||!html.includes('rel="alternate" hreflang="pt-PT"'))fail(label+" is missing homepage hreflang links.");
 if(!html.includes('"inLanguage":["en","pt-PT","es","fr","de"]'))fail(label+" is missing all five website language declarations.");
}
const studio=await read("public/studio.css");
try{await transform(studio,{loader:"css"});}catch(error){fail("CSS syntax failed: "+error.message);}
try{await transform(studio,{loader:"css"});}catch(error){fail("CSS syntax failed: "+error.message);}

for(const [label,html] of [["English homepage",enHome],["Portuguese homepage",ptHome]]){if(!html.includes('src="/analytics-consent.js"'))fail(label+" is missing the analytics consent loader.");if(!html.includes("/og-cover.png"))fail(label+" is missing the social preview image.");}
for(const token of ["--studio-bg:#F4FAF6","--studio-green:#138452","--studio-blue:#477FC1",".studio-tool-layout",".studio-primary",".favicon-live-preview","prefers-reduced-motion"])if(!studio.includes(token))fail("Studio design is missing "+token);

const build=await read("scripts/build.mjs");
for(const token of ["node_modules","codecs","jszip.min.js","wasm-feature-detect","/studio.css","renderHomeTools","active.tools.length"])if(!build.includes(token))fail("Build script is missing "+token);
if(build.includes("83 free online tools")||build.includes("83 ferramentas online grátis"))fail("Build script still contains the former catalogue size.");
if(!build.includes('["tools","pt/tools"]'))fail("Build must remove the legacy static tool pages so the Worker owns all routes.");
const worker=await read("worker.js");
if(!worker.includes('Response.redirect(new URL(normalized+"/"+url.search,url.origin),301)'))fail("Worker must permanently redirect generated page URLs to their trailing-slash canonical.");
if(!worker.includes('!url.pathname.endsWith("/")')||!worker.includes("routeForWorker(normalized)"))fail("Canonical redirect must only run for generated page routes.");

if(wrangler.routes.some(route=>route.pattern==="nexaurenstory.com"))fail("The apex domain must stay on the Nexauren Central Hub Worker, not Tools.");
if(worker.includes('if(url.hostname.toLowerCase()==="nexaurenstory.com")'))fail("Tools Worker must not redirect the apex domain to Tools.");
if(!worker.includes('const STATIC_TOOL_PAGES = new Set(["dynamic-qr-code-generator-free"]); '.trim()))fail("The Worker does not preserve the dynamic QR static landing page.");
if(worker.includes("handleDiscoverApi")||worker.includes("DISCOVER_DB")||worker.includes("getPublishedApps"))fail("Retired Discover runtime is still imported in the Tools Worker.");
if(!worker.includes('const STATIC_TOOL_PAGES = new Set(["dynamic-qr-code-generator-free"]);'))fail("Dynamic QR static page bypass is missing.");
if(!build.includes('routes.add("/tools/dynamic-qr-code-generator-free/")')||!build.includes('routes.add("/pt/tools/dynamic-qr-code-generator-free/")'))fail("Dynamic QR English and Portuguese routes are missing from the sitemap build.");
for(const path of ["public/tools/dynamic-qr-code-generator-free/index.html","public/pt/tools/dynamic-qr-code-generator-free/index.html"])if(!await exists(path))fail("Missing preserved dynamic QR page: "+path);


const imageEngine=await read("public/engines/image-engine.js");
for(const token of ["/vendor/codecs/webp/index.js","/vendor/codecs/jpeg/index.js","/vendor/codecs/oxipng/index.js","/vendor/codecs/resize/index.js",'avif:"avif"','heic:"heic"','png:"png"',"blob.size>=file.size","URL.createObjectURL","file.arrayBuffer","image.onload","image.onerror","ftyp","detectImageFormat"])if(!imageEngine.includes(token))fail("Image engine is missing "+token);
if(!imageEngine.includes("Your original is unchanged"))fail("Image compressor must keep the original untouched when output is not smaller.");
const imageBuild=await read("scripts/build.mjs");
for(const token of ['"avif"','"png"','"@discourse","heic"'])if(!imageBuild.includes(token))fail("Image build is missing local decoder asset "+token+".");
if(!imageEngine.includes("IMAGE_MAX_PIXELS")||!imageEngine.includes("imageToBoundedData"))fail("Image decoding must cap raster memory for large images.");
if(imageEngine.indexOf('if(id==="image-base64")')>imageEngine.indexOf("let data=await readImage"))fail("Base64 conversion must not decode the image into a full raster first.");
const pdfEngine=await read("public/engines/pdf-engine.js");
if(!pdfEngine.includes("PDF_MAX_RENDER_PIXELS"))fail("PDF rendering must cap canvas memory for large pages.");
for(const token of ["pdf-compressor","pdf-merger","pdf-splitter","pdf-to-jpg","jpg-to-pdf","pdf-rotate","pdf-remove-pages","pdf-reorder-pages","pdf-duplicate-page","pdf-clean-metadata"])if(!pdfEngine.includes(token))fail("PDF engine is missing "+token);
const textEngine=await read("public/engines/text-engine.js");
for(const token of ["text-word-counter","text-case-converter","text-find-replace","json-formatter","json-minifier","json-validator","jwt-decoder","regex-tester","timestamp-converter","url-parser","html-escape","css-minifier","csv-validator","base64-toolkit","password-generator","unit-converter","percentage-calculator","percentage-change","uuid-generator","lorem-generator"])if(!textEngine.includes(token))fail("Text engine is missing "+token);
if(!await exists("public/og-cover.png"))fail("The social preview PNG is missing from public assets.");
const faviconEngine=await read("public/engines/favicon-engine.js");
for(const token of ["drawFaviconPreview","runFaviconTool","favicon.svg","favicon.ico","apple-touch-icon.png","site.webmanifest","favicon-512x512.png"])if(!faviconEngine.includes(token))fail("Favicon engine is missing "+token);
if(!active.tools.some(tool=>tool.id==="favicon-generator"&&tool.path==="/tools/favicon-generator"))fail("Favicon Studio is missing from the active catalogue.");
const audioEngine=await read("public/engines/audio-engine.js");
for(const token of ["audio-cutter","audio-normalizer","audio-trim-silence","audio-volume","audio-fade-in","audio-fade-out","audio-reverse","audio-speed","audio-mono","audio-info","MAX_BYTES","makeWav"])if(!audioEngine.includes(token))fail("Audio engine is missing "+token);
const restoredEngine=await read("public/engines/restored-tools-engine.js");
for(const tool of active.tools.filter(item=>["text","converters","generators","calculators","colors","dates"].includes(item.category))){
 if(!restoredEngine.includes(tool.id)&&!textEngine.includes(tool.id))fail("Restored text or utility engine is missing "+tool.id);
}

const qrEngine=await read("public/engines/qr-engine.js");
for(const token of ["qr-code-generator","qr-code-scanner","wifi-qr-code-generator","qr-whatsapp-generator","qr-email-generator","qr-vcard-generator","qr-location-generator","bulk-qr-code-generator","getUserMedia"])if(!qrEngine.includes(token))fail("QR engine is missing "+token);
const appEngine=await read("public/tools-engine.js");
for(const token of ["/engines/image-engine.js","/engines/pdf-engine.js","/engines/qr-engine.js","/engines/text-engine.js","/engines/audio-engine.js","/engines/restored-tools-engine.js","/engines/favicon-engine.js","data-camera-start"])if(!appEngine.includes(token))fail("Tool router is missing "+token);
if(!appEngine.includes('window.gtag("event","tool_run"'))fail("Tool usage analytics event is missing.");

if(!build.includes("function inlineIcon")||!build.includes("inlineIcon(category.id)"))fail("Homepage SVG icon mapping is missing.");
if(!studio.includes(".nx-icon{"))fail("SVG icon styling is missing.");
const checkFiles=[
 "worker.js","worker/pages.js","worker/seo-map.js","worker/seo-all.js","worker/seo-revival.js","worker/seo-multilingual.js","scripts/build.mjs","scripts/check.mjs","scripts/verify-output.mjs","scripts/smoke-restored-tools.mjs",
 "public/tools-engine.js","public/engines/image-engine.js","public/engines/pdf-engine.js","public/engines/qr-engine.js","public/engines/text-engine.js","public/engines/audio-engine.js","public/engines/restored-tools-engine.js","public/site-static.js"
];
for(const file of checkFiles){
 const result=spawnSync(process.execPath,["--check",file],{encoding:"utf8"});
 if(result.status!==0)fail("JavaScript syntax failed: "+file+"\n"+(result.stderr||result.stdout||""));
}
const localePrefixes={en:"",pt:"/pt",es:"/es",fr:"/fr",de:"/de"};
for(const tool of active.tools){
 for(const locale of ["en","pt","es","fr","de"]){
  const html=renderSitePage(localePrefixes[locale]+tool.path,locale,active,translations);
  const meta=SEO_MAP.tools[tool.id]?.[locale];
  if(!html||!html.includes("<!doctype html>"))fail("Tool route failed to render: "+tool.id+" ("+locale+").");
  if(!html?.includes("<title>"+htmlEscape(meta?.title)+"</title>")||!html?.includes("<h1>"+htmlEscape(meta?.h1)+"</h1>"))fail("SEO title or H1 missing: "+tool.id+" ("+locale+").");
  if(!html?.includes('data-tool-id="'+tool.id+'"')||!html?.includes('src="/tools-engine.js"'))fail("Tool workspace missing for "+tool.id+" ("+locale+").");
  if(locale!=="en"&&locale!=="pt"&&!html.includes('lang="'+locale+'"'))fail("Wrong language tag for "+tool.id+" ("+locale+").");
 }
}
for(const locale of ["en","pt","es","fr","de"]){
 const html=renderSitePage(localePrefixes[locale]+"/tools",locale,active,translations);
 if(!html||!html.includes("catalog-page"))fail("Tool directory failed to render in "+locale+".");
 if(!html.includes('data-language-switch'))fail("Missing language selector in "+locale+" directory.");
 if(!html.includes('hreflang="de"')||!html.includes('hreflang="es"')||!html.includes('hreflang="fr"'))fail("Missing five-language hreflang links in "+locale+" directory.");
}
for(const category of active.categories){
 for(const locale of ["en","pt","es","fr","de"]){
  const html=renderSitePage(localePrefixes[locale]+"/tools/"+category.id,locale,active,translations);
  if(!html||!html.includes("<!doctype html>"))fail("Category route failed: "+category.id+" ("+locale+").");
  if(!html.includes('hreflang="de"')||!html.includes('hreflang="es"'))fail("Category hreflang missing: "+category.id+" ("+locale+").");
 }
}
for(const locale of ["en","pt","es","fr","de"]){
 const path=localePrefixes[locale]+"/about";
 const html=renderSitePage(path,locale,active,translations);
 if(!html||!html.includes("<!doctype html>"))fail("Public page did not render: "+path);
}
const scannerInstructions={
 en:["Choose the camera or upload an image","Scan the QR code","Review, copy or open the result"],
 pt:["Escolhe a câmara ou adiciona uma imagem","Lê o QR Code","Revê, copia ou abre o resultado"],
 es:["Elige la cámara o sube una imagen","Escanea el código QR","Revisa, copia o abre el resultado"],
 fr:["Choisissez la caméra ou importez une image","Scannez le code QR","Vérifiez, copiez ou ouvrez le résultat"],
 de:["Kamera wählen oder ein Bild hochladen","QR-Code scannen","Ergebnis prüfen, kopieren oder öffnen"]
};
for(const locale of ["en","pt","es","fr","de"]){
 const scanner=renderSitePage(localePrefixes[locale]+"/tools/qr-code-scanner",locale,active,translations);
 const expectedLanguage=locale==="pt"?"pt-PT":locale;
 for(const phrase of scannerInstructions[locale])if(!scanner.includes(phrase))fail("QR scanner instructions are not localized correctly in "+locale+".");
 if(!scanner.includes('"inLanguage":"'+expectedLanguage+'"'))fail("HowTo schema has an incorrect inLanguage value for "+locale+".");
 if(scanner.includes("Choose a file or complete the required fields.")||scanner.includes("Selecciona o ficheiro ou preenche os campos necessários."))fail("Generic HowTo steps remain on the QR scanner ("+locale+").");
 if(locale!=="pt"&&(scanner.includes("OS TEUS DADOS")||scanner.includes("Configura a ferramenta")||scanner.includes("Como utilizar:")))fail("Portuguese interface text leaked into the "+locale+" QR scanner page.");
 const directory=renderSitePage(localePrefixes[locale]+"/tools",locale,active,translations);
 const expectedHeading=locale==="pt"?"Encontra a ferramenta certa.":locale==="en"?"Find the right tool.":translations[locale]?.["Find the right tool."]||"Find the right tool.";
 if(!directory.includes(expectedHeading))fail("Directory heading is not localized in "+locale+".");
}
const resultPanelTranslations={
 es:["Paso 1 · Añade tus datos","Texto o datos de entrada","● Procesamiento en el dispositivo","Tu resultado","Listo","Copiar resultado","Limpiar","Descargar"],
 fr:["Étape 1 · Ajoutez vos données","Texte ou données d’entrée","● Traitement sur l’appareil","Votre résultat","Prêt","Copier le résultat","Effacer","Télécharger"],
 de:["Schritt 1 · Eingaben hinzufügen","Eingabetext oder Daten","● Verarbeitung auf dem Gerät","Dein Ergebnis","Bereit","Ergebnis kopieren","Leeren","Herunterladen"]
};
for(const locale of ["es","fr","de"]){
 const scanner=renderSitePage(localePrefixes[locale]+"/tools/qr-code-scanner",locale,active,translations);
 for(const phrase of resultPanelTranslations[locale])if(!scanner.includes(phrase))fail("Tool result panel is not fully localized in "+locale+": "+phrase);
 for(const stale of ["● On-device processing",">Ready</span>","<h2>Your result</h2>"])if(scanner.includes(stale))fail("English result-panel text remains on the "+locale+" QR scanner page: "+stale);
}
if(errors.length){console.error(errors.join("\n"));process.exit(1);}
console.log("Source checks passed: 107 tools, 11 categories, five-language SEO, dictionaries, routes and browser engines.");
