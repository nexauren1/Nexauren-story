import { access, readFile } from "node:fs/promises";
import { renderSitePage } from "../worker/pages.js";
import { SEO_MAP } from "../worker/seo-all.js";

const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
const translations={
 en:JSON.parse(await readFile("public/translations/en.json","utf8")),
 es:JSON.parse(await readFile("public/translations/es.json","utf8")),
 fr:JSON.parse(await readFile("public/translations/fr.json","utf8")),
 de:JSON.parse(await readFile("public/translations/de.json","utf8"))
};
const errors=[];
const htmlEscape=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const exists=async path=>{try{await access(path);return true;}catch{return false;}};
const requireFile=async path=>{if(!await exists(path))errors.push("Missing production asset: "+path);};

for(const path of [
 "dist/index.html","dist/pt/index.html","dist/404.html","dist/sitemap.xml","dist/robots.txt","dist/translations/en.json","dist/translations/es.json","dist/translations/fr.json","dist/translations/de.json",
 "dist/studio.css","dist/og-cover.png","dist/analytics-consent.js","dist/tools-engine.js","dist/engines/image-engine.js","dist/engines/pdf-engine.js","dist/engines/audio-engine.js","dist/engines/restored-tools-engine.js",
 "dist/engines/qr-engine.js","dist/engines/text-engine.js","dist/engines/favicon-engine.js","dist/data/activeTools.json",
 "dist/vendor/qrcode.min.js","dist/vendor/jsQR.js","dist/vendor/pdf-lib.min.js","dist/vendor/pdf.mjs",
 "dist/vendor/pdf.worker.mjs","dist/vendor/jszip.min.js",
 "dist/vendor/codecs/webp/index.js","dist/vendor/codecs/jpeg/index.js",
 "dist/vendor/codecs/oxipng/index.js","dist/vendor/codecs/resize/index.js",
 "dist/vendor/wasm-feature-detect/dist/esm/index.js"
])await requireFile(path);

if(active.tools.length!==107)errors.push("The published catalogue does not contain exactly 107 tools.");
if(active.categories.length!==11)errors.push("The published catalogue does not contain exactly 11 categories.");
if(!await exists("dist/tools/dynamic-qr-code-generator-free/index.html")||!await exists("dist/pt/tools/dynamic-qr-code-generator-free/index.html"))errors.push("The preserved dynamic QR English and Portuguese landing pages are missing from production output.");
if(await exists("dist/discover")||await exists("dist/data/discover")||await exists("dist/apps")||await exists("dist/pt/apps"))errors.push("Retired Discover or app catalogue assets remain in production.");

const home=await readFile("dist/index.html","utf8").catch(()=>"");
const ptHome=await readFile("dist/pt/index.html","utf8").catch(()=>"");
for(const [label,html,language] of [["English homepage",home,"en"],["Portuguese homepage",ptHome,"pt-PT"]]){
 if(!html.includes('href="/studio.css'))errors.push(label+" does not load Studio CSS.");
 if((html.match(/class="nr-category-card"/g)||[]).length!==active.categories.length)errors.push(label+" does not contain all eleven category cards.");
 const prefix=language==="pt-PT"?"/pt":"";
 if(html.includes("site-static.css")||html.includes("site-enhancements.css")||html.includes("home-redesign.css"))errors.push(label+" still uses the former design system.");
 if((html.match(/class="nr-popular-card"/g)||[]).length!==10)errors.push(label+" does not contain exactly ten priority tool cards.");
 if(!html.includes("107"))errors.push(label+" does not advertise the new 107-tool catalogue.");
 if(!html.includes("/og-cover.png"))errors.push(label+" has no social preview image metadata.");
 if(!html.includes('src="/analytics-consent.js"'))errors.push(label+" is missing the analytics consent loader.");
 if(html.includes("discover.nexaurenstory.com")&&!/Discover\s*\((?:paused|em pausa)\)/i.test(html))errors.push(label+" must label Discover as paused while the site is suspended.");
 if(!html.includes('name="robots" content="index,follow,max-image-preview:large"'))errors.push(label+" is missing indexable metadata.");
 if(!html.includes('lang="'+language+'"'))errors.push(label+" has the wrong language.");
}
if(!home.includes("<title>107 Free Online Tools for QR, PDF, Images &amp; More | Nexauren</title>"))errors.push("English homepage title is not aligned to 107 tools.");
if(!ptHome.includes("<title>107 Ferramentas Online Grátis para QR, PDF e Imagens | Nexauren</title>"))errors.push("Portuguese homepage title is not aligned to 107 tools.");

const catalog=await readFile("dist/data/activeTools.json","utf8");
const builtCatalog=JSON.parse(catalog);
if(builtCatalog.tools.length!==107||builtCatalog.categories.length!==11)errors.push("Generated catalogue JSON is not the 107-tool, 11-category version.");

const sitemap=await readFile("dist/sitemap.xml","utf8").catch(()=>"");
const robots=await readFile("dist/robots.txt","utf8").catch(()=>"");
for(const hreflang of ["en","pt-PT","es","fr","de","x-default"]){
 if(!sitemap.includes('hreflang="'+hreflang+'"'))errors.push("Sitemap is missing hreflang "+hreflang+".");
}
if(!robots.includes("Sitemap: https://tools.nexaurenstory.com/sitemap.xml"))errors.push("robots.txt does not point to the new sitemap.");
if(!sitemap.includes("<loc>https://tools.nexaurenstory.com/tools/dynamic-qr-code-generator-free/</loc>"))errors.push("Sitemap is missing the English dynamic QR landing page.");
if(!sitemap.includes("<loc>https://tools.nexaurenstory.com/pt/tools/dynamic-qr-code-generator-free/</loc>"))errors.push("Sitemap is missing the Portuguese dynamic QR landing page.");
for(const [pagePath,canonical] of [
 ["dist/tools/dynamic-qr-code-generator-free/index.html","https://tools.nexaurenstory.com/tools/dynamic-qr-code-generator-free/"],
 ["dist/pt/tools/dynamic-qr-code-generator-free/index.html","https://tools.nexaurenstory.com/pt/tools/dynamic-qr-code-generator-free/"]
]){
 const html=await readFile(pagePath,"utf8").catch(()=>"");
 if(!html.includes('<link rel="canonical" href="'+canonical+'">'))errors.push("Dynamic QR canonical URL is incorrect: "+pagePath);
 if(!html.toLowerCase().includes("qr code"))errors.push("Dynamic QR landing page content is missing: "+pagePath);
}

const localePrefixes={en:"",pt:"/pt",es:"/es",fr:"/fr",de:"/de"};
for(const tool of active.tools){
 for(const locale of ["en","pt","es","fr","de"]){
  const route=localePrefixes[locale]+tool.path+"/";
  if(!sitemap.includes("<loc>https://tools.nexaurenstory.com"+route+"</loc>"))errors.push("Sitemap is missing "+locale+" route "+route);
  const html=renderSitePage(localePrefixes[locale]+tool.path,locale,active,translations);
  const seo=SEO_MAP.tools[tool.id]?.[locale];
  if(!html||!html.includes('data-tool-id="'+tool.id+'"'))errors.push("Worker-rendered workspace missing "+tool.id+" ("+locale+").");
  if(!html?.includes("<title>"+htmlEscape(seo?.title)+"</title>")||!html?.includes("<h1>"+htmlEscape(seo?.h1)+"</h1>"))errors.push("Localized tool SEO missing: "+tool.id+" ("+locale+").");
  if(!html?.includes('lang="'+(locale==="pt"?"pt-PT":locale)+'"'))errors.push("Incorrect HTML lang on "+tool.id+" ("+locale+").");
  if(!html?.includes('rel="canonical" href="https://tools.nexaurenstory.com'+route+'"'))errors.push("Canonical missing on "+tool.id+" ("+locale+").");
  if(!html?.includes('hreflang="de"')||!html?.includes('hreflang="es"')||!html?.includes('hreflang="fr"'))errors.push("Five-language hreflang missing on "+tool.id+" ("+locale+").");
 }
}
for(const category of active.categories){
 for(const locale of ["en","pt","es","fr","de"]){
  const route=localePrefixes[locale]+"/tools/"+category.id+"/";
  if(!sitemap.includes("<loc>https://tools.nexaurenstory.com"+route+"</loc>"))errors.push("Sitemap is missing "+locale+" category "+route);
  const html=renderSitePage(localePrefixes[locale]+"/tools/"+category.id,locale,active,translations);
  if(!html||!html.includes("<!doctype html>"))errors.push("Category page did not render: "+category.id+" ("+locale+").");
 }
}
for(const locale of ["es","fr","de"]){
 for(const route of [localePrefixes[locale]+"/tools/",localePrefixes[locale]+"/tools/audio/",localePrefixes[locale]+"/tools/qr/"]){
  const html=renderSitePage(route,locale,active,translations);
  if(!html||!html.includes("catalog-page")&&route.endsWith("/tools/"))errors.push("Localized directory did not render: "+route);
 }
}
if(errors.length){console.error(errors.join("\n"));process.exit(1);}
console.log("Production output verified: 107 tools, 11 categories, 535 localized tool routes, five-language SEO and hreflang sitemap.");
