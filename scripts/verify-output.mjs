import { access, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { renderSitePage } from "../worker/pages.js";

const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
const translations=JSON.parse(await readFile("public/translations/en.json","utf8"));
const errors=[];
const check=async(path)=>{try{await access(path);}catch{errors.push("Missing: "+path);}};
for(const path of ["dist/index.html","dist/pt/index.html","dist/404.html","dist/sitemap.xml","dist/robots.txt","dist/discover/discover.css","dist/discover/discover.js","dist/discover/hero-creator.webp","dist/tools-engine.js","dist/account.js","dist/nexauren-symbol.svg","dist/data/activeTools.json","dist/site-static.css","dist/site-enhancements.css","dist/vendor/qrcode.min.js","dist/vendor/jsQR.js","dist/vendor/pdf-lib.min.js","dist/vendor/pdf.mjs","dist/vendor/pdf.worker.mjs","dist/r/index.html"])await check(path);

for(const slug of ["dynamic-qr-code-generator-free","qr-code-generator","qr-code-scanner","uid-generator","wifi-qr-code-generator"]){
  for(const lang of ["","pt/"])await check(join("dist",lang,"tools",slug,"index.html"));
}
for(const slug of ["image-tools","pdf-max","qr-studio","archiver","music-player"]){
  for(const lang of ["","pt/"])await check(join("dist",lang,"apps",slug,"index.html"));
}
const home=await readFile("dist/index.html","utf8").catch(()=> "");
const ptHome=await readFile("dist/pt/index.html","utf8").catch(()=> "");
if(!home.includes("Hello. What would you like to"))errors.push("English homepage is not visitor-first.");
if(!ptHome.includes("Olá. O que gostarias de"))errors.push("Portuguese homepage is not visitor-first.");
if(!home.includes('href="/nexauren-symbol.svg"')||!ptHome.includes('href="/nexauren-symbol.svg"'))errors.push("Homepage is missing the canonical Nexauren symbol.");
for(const slug of ["about","contact","privacy","terms","cookies","faq","story","app-development","legal-notice"]){
  for(const [path,lang] of [["/"+slug,"en"],["/pt/"+slug,"pt"]]){
    const html=renderSitePage(path,lang,active,translations);
    if(typeof html!=="string"||!html.includes("<!doctype html>"))errors.push("Information page did not render: "+path);
  }
}
const sitemap=await readFile("dist/sitemap.xml","utf8").catch(()=> "");
const robots=await readFile("dist/robots.txt","utf8").catch(()=> "");
if(robots.includes("Sitemap: https://nexaurenstory.com/discover/sitemap.xml"))errors.push("The static robots.txt must not announce Discover indexing before the platform setting is enabled.");
if(!sitemap.includes("https://nexaurenstory.com/discover/")||!sitemap.includes("https://nexaurenstory.com/pt/discover/"))errors.push("Main sitemap is missing Nexauren Discover entry pages.");
const discoverWorker=await readFile("worker.js","utf8");
if(!discoverWorker.includes("/discover/categories/")||!discoverWorker.includes("discoverSitemapResponse"))errors.push("Worker is missing dynamic Nexauren Discover category or sitemap routes.");
if(!discoverWorker.includes('normalized==="/robots.txt"')||!discoverWorker.includes("/discover/sitemap.xml"))errors.push("Worker must conditionally announce the Discover sitemap in robots.txt.");
for(const tool of active.tools)if(!sitemap.includes("nexaurenstory.com"+tool.path+"/"))errors.push("Sitemap missing "+tool.path);
for(const slug of ["about","contact","privacy","terms","cookies","faq","story","app-development","legal-notice"])for(const prefix of ["","pt/"])if(!sitemap.includes("https://nexaurenstory.com/"+prefix+slug+"/"))errors.push("Sitemap missing information page /"+prefix+slug+"/");

for(const [path,lang] of [["/tools","en"],["/pt/tools","pt"],["/apps","en"],["/pt/apps","pt"],["/account","en"],["/pt/account","pt"],["/about","en"],["/pt/about","pt"],["/contact","en"],["/pt/privacy","pt"]]){
  const html=renderSitePage(path,lang,active,translations);
  if(typeof html!=="string"||!html.includes("<!doctype html>"))errors.push("Missing on-demand page rendering: "+path);
  if(html&&!html.includes('href="/site-enhancements.css"'))errors.push("Dynamic page missing brand stylesheet: "+path);
}
for(const cat of active.categories){
  for(const [path,lang] of [["/tools/"+cat.id,"en"],["/pt/tools/"+cat.id,"pt"]]){
    if(!renderSitePage(path,lang,active,translations))errors.push("Category renderer failed: "+path);
  }
}
const authored=new Set(["dynamic-qr-code-generator-free","qr-code-generator","qr-code-scanner","uid-generator","wifi-qr-code-generator"]);
for(const tool of active.tools){
  const page=renderSitePage(tool.path,"en",active,translations);
  if(authored.has(tool.id)){if(page!==null)errors.push("Specialist tool is not left to its authored page: "+tool.id);}
  else if(!page)errors.push("Generic tool is not rendered dynamically: "+tool.id);
}
async function inspectStaticHtml(folder){
  for(const entry of await readdir(folder,{withFileTypes:true})){
    const path=join(folder,entry.name);
    if(entry.isDirectory()){await inspectStaticHtml(path);continue;}
    if(!entry.isFile()||!entry.name.toLowerCase().endsWith(".html"))continue;
    const normalizedPath=path.split(String.fromCharCode(92)).join("/");
    if(normalizedPath.endsWith("/r/index.html"))continue;
    const html=await readFile(path,"utf8");
    if(!html.includes('href="/nexauren-symbol.svg"'))errors.push("Canonical brand icon missing: "+path);
    if(html.includes("/favicon.png")||html.includes("/favicon.svg"))errors.push("Legacy icon reference remains: "+path);
    if(!/<meta name="theme-color" content="#176DE5">/i.test(html))errors.push("Blue browser theme missing: "+path);
    if(!html.includes('href="/site-enhancements.css"'))errors.push("Shared brand stylesheet missing: "+path);
    if(html.includes("cdn.jsdelivr.net/npm/qrcode@1.5.4")||html.includes("cdn.jsdelivr.net/npm/jsqr@1.4.0"))errors.push("QR page still depends on a remote QR CDN: "+path);

    if(html.includes('<html lang="pt-PT"')){
      if(html.includes('>Nexauren Store</a>'))errors.push("Portuguese page still has the English store label: "+path);
      if(html.includes('aria-label="Open menu"')||html.includes('aria-label="Primary navigation"'))errors.push("Portuguese page has English accessibility labels: "+path);
      for(const segment of ["about","contact","privacy","terms","account"]){
        if(html.includes('href="/'+segment+'"')||html.includes('href="/'+segment+'/"'))errors.push("Portuguese page contains an English-only internal route: "+path+" -> "+segment);
      }
    }
  }
}
await inspectStaticHtml("dist");
const resolver=await readFile("dist/r/index.html","utf8").catch(()=> "");
if(!resolver.includes('src="/nexauren-symbol.svg"'))errors.push("Dynamic QR resolver is missing the canonical Nexauren symbol.");
if(errors.length){console.error(errors.join("\n"));process.exit(1);}
console.log("Output verification passed: source assets, 83 dynamic tool routes, bilingual Worker pages and five authored specialist tools.");
