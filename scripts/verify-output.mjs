import { access, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
const errors=[];
const check=async(path)=>{try{await access(path);}catch{errors.push("Missing: "+path);}};
for(const path of ["dist/index.html","dist/pt/index.html","dist/tools/index.html","dist/pt/tools/index.html","dist/apps/index.html","dist/pt/apps/index.html","dist/account/index.html","dist/pt/account/index.html","dist/404.html","dist/sitemap.xml","dist/robots.txt","dist/tools-engine.js","dist/account.js","dist/nexauren-symbol.svg","dist/data/activeTools.json","dist/site-static.css","dist/site-enhancements.css"])await check(path);
for(const tool of active.tools){
  await check(join("dist",tool.path.slice(1),"index.html"));
  await check(join("dist","pt",tool.path.slice(1),"index.html"));
}
for(const cat of active.categories){
  await check(join("dist","tools",cat.id,"index.html"));
  await check(join("dist","pt","tools",cat.id,"index.html"));
}

const home=await readFile("dist/index.html","utf8").catch(()=> "");
const pt=await readFile("dist/pt/index.html","utf8").catch(()=> "");
const listing=await readFile("dist/tools/index.html","utf8").catch(()=> "");
if(!home.includes("Hello. What would you like to"))errors.push("English homepage is not visitor-first.");
if(!pt.includes("Olá. O que gostarias de"))errors.push("Portuguese homepage is not visitor-first.");
if((listing.match(/data-directory-tool/g)||[]).length!==active.tools.length)errors.push("Tool directory count mismatch.");
if(!home.includes('href="/nexauren-symbol.svg"')||!pt.includes('href="/nexauren-symbol.svg"'))errors.push("Homepage is missing the canonical Nexauren symbol.");
const sitemap=await readFile("dist/sitemap.xml","utf8").catch(()=> "");
for(const tool of active.tools)if(!sitemap.includes("nexaurenstory.com"+tool.path))errors.push("Sitemap missing "+tool.path);

async function inspectHtml(folder){
  for(const entry of await readdir(folder,{withFileTypes:true})){
    const path=join(folder,entry.name);
    if(entry.isDirectory()){await inspectHtml(path);continue;}
    if(!entry.isFile()||!entry.name.toLowerCase().endsWith(".html"))continue;
    const rel=path.replaceAll("\\","/");
    const html=await readFile(path,"utf8");
    if(rel.endsWith("/r/index.html"))continue;
    if(!html.includes('href="/nexauren-symbol.svg"'))errors.push("Canonical brand icon missing: "+path);
    if(html.includes("/favicon.png")||html.includes("/favicon.svg"))errors.push("Legacy icon reference remains: "+path);
    if(!/<meta name="theme-color" content="#8CCEFF">/i.test(html))errors.push("Sky-blue browser theme missing: "+path);
    if(!html.includes('href="/site-enhancements.css"'))errors.push("Shared brand stylesheet missing: "+path);
    if(html.includes('<html lang="pt-PT"')&&/href="\/(?:about|contact|privacy|terms|account)\/?"/i.test(html)){
      errors.push("Portuguese page contains an English-only internal route: "+path);
    }
  }
}
await inspectHtml("dist");
const resolver=await readFile("dist/r/index.html","utf8").catch(()=> "");
if(!resolver.includes('src="/nexauren-symbol.svg"'))errors.push("Dynamic QR resolver is missing the canonical Nexauren symbol.");

if(errors.length){console.error(errors.join("\n"));process.exit(1);}
console.log("Output verification passed:",active.tools.length,"tools, bilingual routes, one canonical brand symbol and localized navigation.");
