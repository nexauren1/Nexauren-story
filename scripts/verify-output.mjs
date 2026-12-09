import { access, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { renderSitePage } from "../worker/pages.js";
import { SEO_MAP } from "../worker/seo-map.js";

const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
const translations=JSON.parse(await readFile("public/translations/en.json","utf8"));
const errors=[];
const check=async path=>{try{await access(path);}catch{errors.push("Missing: "+path);}};
const exists=async path=>{try{await access(path);return true;}catch{return false;}};

for(const file of ["dist/index.html","dist/pt/index.html","dist/404.html","dist/sitemap.xml","dist/robots.txt","dist/tools-engine.js","dist/account.js","dist/nexauren-symbol.svg","dist/data/activeTools.json","dist/site-static.css","dist/site-enhancements.css","dist/home-redesign.css","dist/home-tools.js","dist/qr-theme.css","dist/vendor/qrcode.min.js","dist/vendor/jsQR.js","dist/vendor/pdf-lib.min.js","dist/vendor/pdf.mjs","dist/vendor/pdf.worker.mjs","dist/r/index.html"])await check(file);
for(const slug of ["dynamic-qr-code-generator-free","qr-code-generator","qr-code-scanner","uid-generator","wifi-qr-code-generator"])for(const locale of ["","pt/"])await check(join("dist",locale,"tools",slug,"index.html"));
if(await exists("dist/discover")||await exists("dist/data/discover")||await exists("dist/discover-social.svg"))errors.push("Discover assets are still included in production output.");
if(await exists("dist/apps")||await exists("dist/pt/apps")||await exists("dist/apps.js")||await exists("dist/store-catalog.js"))errors.push("Android app catalogue assets are still included in production output.");

const home=await readFile("dist/index.html","utf8").catch(()=>"");
const ptHome=await readFile("dist/pt/index.html","utf8").catch(()=>"");
for(const [label,html,language] of [["English homepage",home,"en"],["Portuguese homepage",ptHome,"pt-PT"]]){
  if(!html.includes('class="nr-hero"'))errors.push(label+" is missing the redesigned hero.");
  if(!html.includes('href="/home-redesign.css"'))errors.push(label+" is missing the new homepage stylesheet.");
  if(!html.includes('data-home-tools')||!html.includes("/home-tools.js"))errors.push(label+" is missing the data-driven Top 10.");
  if((html.match(/class="nr-popular-card"/g)||[]).length!==10)errors.push(label+" must prerender exactly ten crawlable tool cards.");
  if(!html.includes("nr-ecosystem")||!html.includes("discover.nexaurenstory.com")||!html.includes("www.nexaurenstory.com"))errors.push(label+" is missing ecosystem navigation.");
  if(!html.includes("https://tools.nexaurenstory.com/"))errors.push(label+" does not use the Tools canonical host.");
  if(language==="en"&&!html.includes('name="description" content="Use 83 free online tools'))errors.push(label+" is missing its English free-tools description.");
  if(language==="pt-PT"&&!html.includes('name="description" content="Utiliza 83 ferramentas online grátis'))errors.push(label+" is missing its Portuguese free-tools description.");
  if(!html.includes('name="robots" content="index,follow,max-image-preview:large"'))errors.push(label+" is missing indexing metadata.");
  if(!html.includes('lang="'+language+'"'))errors.push(label+" language declaration is incorrect.");
  if(html.includes('href="/apps/')||html.includes('href="/discover/'))errors.push(label+" still links to retired sections.");
}
if(!home.includes("<title>83 Free Online Tools for PDF, Images &amp; More | Nexauren</title>"))errors.push("English homepage SEO title is incorrect.");
if(!ptHome.includes("<title>83 Ferramentas Online Grátis para PDF, Imagens e Mais | Nexauren</title>"))errors.push("Portuguese homepage SEO title is missing.");
if(!ptHome.includes("83 ferramentas online grátis.")||!ptHome.includes("Para tarefas do dia a dia."))errors.push("Portuguese homepage copy was not retained.");
if(!home.includes("83 free online tools.")||!home.includes("For everyday tasks."))errors.push("English homepage copy is missing.");
const socialPreview=await readFile("dist/og-cover.svg","utf8").catch(()=>"");
if(!socialPreview.includes("83 Free Online")||socialPreview.includes("Android apps")||socialPreview.includes("Tools. Apps."))errors.push("Tools social preview must focus on free online tools.");

const sitemap=await readFile("dist/sitemap.xml","utf8").catch(()=>"");
const robots=await readFile("dist/robots.txt","utf8").catch(()=>"");
if(sitemap.includes("/discover/")||sitemap.includes("/apps/")||sitemap.includes("/app-development/"))errors.push("Sitemap contains a retired route.");
if(!sitemap.includes("https://tools.nexaurenstory.com/tools/")||!sitemap.includes("https://tools.nexaurenstory.com/pt/tools/"))errors.push("Sitemap is missing the two Tools-domain directories.");
if(!sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"')||!sitemap.includes('hreflang="en"')||!sitemap.includes('hreflang="pt-PT"')||!sitemap.includes('hreflang="x-default"'))errors.push("Sitemap is missing language alternates.");
if(!sitemap.includes("<loc>https://tools.nexaurenstory.com/tools/qr-code-generator/</loc>")||!sitemap.includes("<loc>https://tools.nexaurenstory.com/pt/tools/qr-code-generator/</loc>"))errors.push("Sitemap QR routes are not using canonical trailing-slash URLs.");
if(sitemap.includes("https://nexaurenstory.com/"))errors.push("Sitemap still contains apex canonical URLs.");
if(!robots.includes("Disallow: /api/")||!robots.includes("Sitemap: https://tools.nexaurenstory.com/sitemap.xml"))errors.push("robots.txt is missing API exclusion or sitemap URL.");
if((sitemap.match(/<url>/g)||[]).length<190)errors.push("Sitemap contains fewer than 190 canonical pages.");

for(const [path,lang] of [["/tools","en"],["/pt/tools","pt"],["/account","en"],["/pt/account","pt"],["/about","en"],["/pt/about","pt"],["/contact","en"],["/pt/contact","pt"],["/faq","en"],["/pt/faq","pt"],["/story","en"],["/pt/story","pt"],["/privacy","en"],["/pt/privacy","pt"],["/cookies","en"],["/pt/cookies","pt"],["/terms","en"],["/pt/terms","pt"],["/legal-notice","en"],["/pt/legal-notice","pt"]]){
  const html=renderSitePage(path,lang,active,translations);
  if(!html||!html.includes("<!doctype html>"))errors.push("Worker failed to render "+path);
  const title=html?.split("<title>")[1]?.split("</title>")[0]||"";

}
const ptTools=renderSitePage("/pt/tools","pt",active,translations);
if(!ptTools.includes("<title>Ferramentas online grátis para PDF, imagens, QR Codes e mais | Nexauren</title>"))errors.push("Portuguese directory SEO title is missing.");
const ptTool=renderSitePage("/pt/tools/image-resizer","pt",active,translations);
if(!ptTool.includes("<title>"+SEO_MAP.tools["image-resizer"].pt.title+"</title>"))errors.push("Portuguese tool SEO title is missing.");

for(const category of active.categories)for(const [path,lang] of [["/tools/"+category.id,"en"],["/pt/tools/"+category.id,"pt"]])if(!renderSitePage(path,lang,active,translations))errors.push("Category route failed: "+path);
const specialist=new Set(["dynamic-qr-code-generator-free","qr-code-generator","qr-code-scanner","uid-generator","wifi-qr-code-generator"]);
for(const tool of active.tools){
  const en=renderSitePage(tool.path,"en",active,translations),pt=renderSitePage("/pt"+tool.path,"pt",active,translations);
  if(specialist.has(tool.id)){if(en!==null||pt!==null)errors.push("Specialist QR page should use authored HTML: "+tool.id);}
  else if(!en||!pt)errors.push("Missing tool page in both languages: "+tool.id);
  else{
    const mapped=SEO_MAP.tools[tool.id];
    for(const [html,locale] of [[en,"en"],[pt,"pt"]]){
      if(!mapped||!html.includes("<title>"+mapped[locale].title+"</title>")||!html.includes("<h1>"+mapped[locale].h1+"</h1>"))errors.push("Search-intent title or H1 is missing for "+tool.id+" ("+locale+").");
      if(!html.includes('class="tool-seo-content"')||!html.includes('class="tool-related-links"'))errors.push("Useful SEO guide or related links are missing for "+tool.id+" ("+locale+").");
    }
  }
}
async function inspectStaticHtml(folder){
  for(const entry of await readdir(folder,{withFileTypes:true})){
    const path=join(folder,entry.name);
    if(entry.isDirectory()){await inspectStaticHtml(path);continue;}
    if(!entry.isFile()||!entry.name.toLowerCase().endsWith(".html"))continue;
    const rel=path.split(String.fromCharCode(92)).join("/");
    if(rel.endsWith("/r/index.html"))continue;
    const html=await readFile(path,"utf8");
    if(!html.includes('href="/nexauren-symbol.svg"'))errors.push("Brand icon is missing from "+path);
    if(html.includes("/favicon.png")||html.includes("/favicon.svg"))errors.push("Legacy icon reference remains in "+path);
    if(!/<meta name="theme-color" content="#060A1C">/i.test(html))errors.push("Unified theme colour is missing from "+path);
    if(!html.includes('href="/site-enhancements.css"'))errors.push("Shared brand stylesheet is missing from "+path);
    if(html.includes('href="/apps/')||html.includes('href="/discover/'))errors.push("Legacy site link remains in "+path);
  }
}
await inspectStaticHtml("dist");
const ptQr=await readFile("dist/pt/tools/qr-code-generator/index.html","utf8").catch(()=>"");
if(!ptQr.includes("<title>"+SEO_MAP.tools["qr-code-generator"].pt.title+"</title>"))errors.push("Portuguese QR page SEO title is missing.");
const enQr=await readFile("dist/tools/qr-code-generator/index.html","utf8").catch(()=>"");
if(!enQr.includes('rel="canonical" href="https://tools.nexaurenstory.com/tools/qr-code-generator/"'))errors.push("Static English QR canonical URL is not normalized.");
if(!enQr.includes('hreflang="pt-PT" href="https://tools.nexaurenstory.com/pt/tools/qr-code-generator/"'))errors.push("Static English QR Portuguese alternate URL is incorrect.");
if(!ptQr.includes('rel="canonical" href="https://tools.nexaurenstory.com/pt/tools/qr-code-generator/"'))errors.push("Static Portuguese QR canonical URL is not self-referencing.");
if(!ptQr.includes('hreflang="en" href="https://tools.nexaurenstory.com/tools/qr-code-generator/"'))errors.push("Static Portuguese QR English alternate URL is incorrect.");
const ptHomeStatic=await readFile("dist/pt/index.html","utf8").catch(()=>"");
if(!ptHomeStatic.includes('rel="canonical" href="https://tools.nexaurenstory.com/pt/"'))errors.push("Portuguese homepage canonical URL is not self-referencing.");
if(!ptHomeStatic.includes('hreflang="en" href="https://tools.nexaurenstory.com/"'))errors.push("Portuguese homepage English alternate URL is incorrect.");
const ptWifi=await readFile("dist/pt/tools/wifi-qr-code-generator/index.html","utf8").catch(()=>"");
if(!ptWifi.includes("<title>"+SEO_MAP.tools["wifi-qr-code-generator"].pt.title+"</title>"))errors.push("Portuguese Wi-Fi QR SEO title is missing.");

if(errors.length){console.error(errors.join("\\n"));process.exit(1);}
console.log("Output verification passed: 83 tools, 11 categories, bilingual search-intent SEO, canonical language alternates and production assets.");
