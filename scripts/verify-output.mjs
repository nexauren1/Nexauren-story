import { access, readFile, readdir } from "node:fs/promises";
import { renderSitePage } from "../worker/pages.js";
import { SEO_MAP } from "../worker/seo-map.js";

const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
const translations=JSON.parse(await readFile("public/translations/en.json","utf8"));
const errors=[];
const htmlEscape=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const exists=async path=>{try{await access(path);return true;}catch{return false;}};
const requireFile=async path=>{if(!await exists(path))errors.push("Missing production asset: "+path);};

for(const path of [
 "dist/index.html","dist/pt/index.html","dist/404.html","dist/sitemap.xml","dist/robots.txt",
 "dist/studio.css","dist/og-cover.png","dist/analytics-consent.js","dist/tools-engine.js","dist/engines/image-engine.js","dist/engines/pdf-engine.js",
 "dist/engines/qr-engine.js","dist/engines/text-engine.js","dist/data/activeTools.json",
 "dist/vendor/qrcode.min.js","dist/vendor/jsQR.js","dist/vendor/pdf-lib.min.js","dist/vendor/pdf.mjs",
 "dist/vendor/pdf.worker.mjs","dist/vendor/jszip.min.js",
 "dist/vendor/codecs/webp/index.js","dist/vendor/codecs/jpeg/index.js",
 "dist/vendor/codecs/oxipng/index.js","dist/vendor/codecs/resize/index.js",
 "dist/vendor/wasm-feature-detect/dist/esm/index.js"
])await requireFile(path);

if(active.tools.length!==48)errors.push("The published catalogue does not contain exactly 48 tools.");
if(active.categories.length!==8)errors.push("The published catalogue does not contain exactly 8 categories.");
const staticToolSlug="dynamic-qr-code-generator-free";
for(const directory of ["dist/tools","dist/pt/tools"]){
 const entries=await readdir(directory).catch(()=>[]);
 if(entries.length!==1||entries[0]!==staticToolSlug)errors.push("Unexpected static tool output in "+directory+".");
}
for(const path of [
 "dist/tools/dynamic-qr-code-generator-free/index.html",
 "dist/pt/tools/dynamic-qr-code-generator-free/index.html"
])await requireFile(path);
if(await exists("dist/discover")||await exists("dist/data/discover")||await exists("dist/apps")||await exists("dist/pt/apps"))errors.push("Retired Discover or app catalogue assets remain in production.");

const home=await readFile("dist/index.html","utf8").catch(()=>"");
const ptHome=await readFile("dist/pt/index.html","utf8").catch(()=>"");
for(const [label,html,language] of [["English homepage",home,"en"],["Portuguese homepage",ptHome,"pt-PT"]]){
 if(!html.includes('href="/studio.css'))errors.push(label+" does not load Studio CSS.");
 if((html.match(/class="nr-category-card"/g)||[]).length!==active.categories.length)errors.push(label+" does not contain the eight current category cards.");
 const prefix=language==="pt-PT"?"/pt":"";
 for(const retired of ["audio","colors","dates"])if(html.includes('href="'+prefix+"/tools/"+retired+'/'))errors.push(label+" links to retired category "+retired+".");
 if(html.includes("site-static.css")||html.includes("site-enhancements.css")||html.includes("home-redesign.css"))errors.push(label+" still uses the former design system.");
 if((html.match(/class="nr-popular-card"/g)||[]).length!==10)errors.push(label+" does not contain exactly ten priority tool cards.");
 if(!html.includes("48"))errors.push(label+" does not advertise the new 48-tool catalogue.");
 if(!html.includes("/og-cover.png"))errors.push(label+" has no social preview image metadata.");
 if(!html.includes('src="/analytics-consent.js"'))errors.push(label+" is missing the analytics consent loader.");
 if(html.includes("discover.nexaurenstory.com"))errors.push(label+" links to suspended Discover.");
 if(!html.includes('name="robots" content="index,follow,max-image-preview:large"'))errors.push(label+" is missing indexable metadata.");
 if(!html.includes('lang="'+language+'"'))errors.push(label+" has the wrong language.");
}
if(!home.includes("<title>48 Free Online Tools for QR Codes, Developer Tasks, PDF &amp; Images | Nexauren</title>"))errors.push("English homepage title is not aligned to 48 tools.");
if(!ptHome.includes("<title>48 Ferramentas Online Grátis para QR Codes, Programação, PDF e Imagens | Nexauren</title>"))errors.push("Portuguese homepage title is not aligned to 48 tools.");

const catalog=await readFile("dist/data/activeTools.json","utf8");
const builtCatalog=JSON.parse(catalog);
if(builtCatalog.tools.length!==48||builtCatalog.categories.length!==8)errors.push("Generated catalogue JSON is not the 48-tool, 8-category version.");

const sitemap=await readFile("dist/sitemap.xml","utf8").catch(()=>"");
const robots=await readFile("dist/robots.txt","utf8").catch(()=>"");
if(!sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"')||!sitemap.includes('hreflang="pt-PT"')||!sitemap.includes('hreflang="en"'))errors.push("Sitemap language alternates are missing.");
if(!robots.includes("Sitemap: https://tools.nexaurenstory.com/sitemap.xml"))errors.push("robots.txt does not point to the new sitemap.");
const dynamicQrEn=await readFile("dist/tools/dynamic-qr-code-generator-free/index.html","utf8").catch(()=>"");
const dynamicQrPt=await readFile("dist/pt/tools/dynamic-qr-code-generator-free/index.html","utf8").catch(()=>"");
for(const route of ["/tools/dynamic-qr-code-generator-free/","/pt/tools/dynamic-qr-code-generator-free/"]){
 if(!sitemap.includes("<loc>https://tools.nexaurenstory.com"+route+"</loc>"))errors.push("Sitemap is missing dynamic QR route "+route);
}
if(!dynamicQrEn.includes('<link rel="canonical" href="https://tools.nexaurenstory.com/tools/dynamic-qr-code-generator-free/">'))errors.push("English dynamic QR canonical is incorrect.");
if(!dynamicQrPt.includes('<link rel="canonical" href="https://tools.nexaurenstory.com/pt/tools/dynamic-qr-code-generator-free/">'))errors.push("Portuguese dynamic QR canonical is incorrect.");
if(!dynamicQrEn.includes("<title>Free Dynamic QR Code Generator | Nexauren</title>"))errors.push("English dynamic QR title is missing.");
if(!dynamicQrPt.includes("<title>Gerador de QR Code Dinâmico Grátis | Nexauren</title>"))errors.push("Portuguese dynamic QR title is missing.");
if(!dynamicQrEn.includes("Can I track scans?")||!dynamicQrPt.includes("Posso consultar as leituras?"))errors.push("Dynamic QR analytics limitations are not stated in both languages.");
const qrCategoryEn=renderSitePage("/tools/qr","en",active,translations);
const qrCategoryPt=renderSitePage("/pt/tools/qr","pt",active,translations);
if(!qrCategoryEn?.includes('/tools/dynamic-qr-code-generator-free/'))errors.push("English QR category does not link to the dynamic QR page.");
if(!qrCategoryPt?.includes('/pt/tools/dynamic-qr-code-generator-free/'))errors.push("Portuguese QR category does not link to the dynamic QR page.");
for(const tool of active.tools){
 for(const route of [tool.path+"/","/pt"+tool.path+"/"]){
  if(!sitemap.includes("<loc>https://tools.nexaurenstory.com"+route+"</loc>"))errors.push("Sitemap is missing "+route);
 }
 const en=renderSitePage(tool.path,"en",active,translations);
 const pt=renderSitePage("/pt"+tool.path,"pt",active,translations);
 for(const [html,locale] of [[en,"en"],[pt,"pt"]]){
  const seo=SEO_MAP.tools[tool.id]?.[locale];
  if(!html||!html.includes('data-tool-id="'+tool.id+'"'))errors.push("Worker-rendered workspace is missing "+tool.id+" ("+locale+").");
  if(!html?.includes("<title>"+htmlEscape(seo?.title)+"</title>")||!html?.includes("<h1>"+htmlEscape(seo?.h1)+"</h1>"))errors.push("Tool SEO metadata missing: "+tool.id+" ("+locale+").");
 }
}
for(const category of active.categories){
 for(const route of ["/tools/"+category.id+"/","/pt/tools/"+category.id+"/"]){
  if(!sitemap.includes("<loc>https://tools.nexaurenstory.com"+route+"</loc>"))errors.push("Sitemap is missing category "+route);
 }
}
if(errors.length){console.error(errors.join("\n"));process.exit(1);}
console.log("Production output verified: 48 tools, 8 categories, 96 bilingual tool routes, dynamic QR landing pages, WASM engines, new Studio theme and canonical sitemap.");
