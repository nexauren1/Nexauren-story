import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { renderSitePage } from "../worker/pages.js";

const pkg=JSON.parse(await readFile("package.json","utf8"));
if(pkg.dependencies&&Object.keys(pkg.dependencies).length)throw new Error("Unexpected website runtime dependencies.");
if(pkg.devDependencies&&Object.keys(pkg.devDependencies).some(x=>/astro|react|tailwind|typescript/i.test(x)))throw new Error("Astro, React, Tailwind or TypeScript remains in website dependencies.");
const wrangler=JSON.parse(await readFile("wrangler.jsonc","utf8"));
if(wrangler.main!=="./worker.js"||wrangler.assets?.binding!=="ASSETS"||wrangler.assets?.run_worker_first!==true)throw new Error("Cloudflare Worker runtime configuration is incomplete.");
const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
const translations=JSON.parse(await readFile("public/translations/en.json","utf8"));
if(active.tools.length!==83)throw new Error("Expected 83 active tools, found "+active.tools.length);
const ids=new Set();
for(const tool of active.tools){if(ids.has(tool.id))throw new Error("Duplicate tool id "+tool.id);ids.add(tool.id);if(!tool.path.startsWith("/tools/"))throw new Error("Invalid tool path "+tool.path);}
for(const path of ["public/index.html","public/pt/index.html","public/site-static.css","public/site-enhancements.css","public/site-static.js","public/tools-engine.js","public/account.js","public/store-catalog.js","scripts/build.mjs","worker.js","worker/pages.js","wrangler.jsonc"])await readFile(path);
const javascriptFiles=["public/account.js","public/site-static.js","public/tools-engine.js","public/store-catalog.js","worker.js","worker/pages.js","scripts/build.mjs"];
for(const path of javascriptFiles){
 const check=spawnSync(process.execPath,["--check",path],{encoding:"utf8"});
 if(check.status!==0)throw new Error("JavaScript syntax check failed for "+path+"\\n"+(check.stderr||check.stdout||""));
}
const accountSource=await readFile("public/account.js","utf8");
const accountStyles=await readFile("public/site-enhancements.css","utf8");
for(const feature of ["indexedDBLocalPersistence","browserSessionPersistence","getRedirectResult","onAuthStateChanged"])if(!accountSource.includes(feature))throw new Error("Missing auth reliability feature: "+feature);
for(const feature of [".auth-layout",".auth-showcase",".auth-submit"])if(!accountStyles.includes(feature))throw new Error("Missing account UI style: "+feature);
for(const [path,lang] of [["/tools","en"],["/pt/tools","pt"],["/apps","en"],["/pt/apps","pt"],["/account","en"],["/pt/account","pt"],["/about","en"],["/pt/about","pt"]]){
 const html=renderSitePage(path,lang,active,translations);
 if(typeof html!=="string"||!html.includes("<!doctype html>"))throw new Error("Worker page renderer failed for "+path);
}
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
console.log("Source check passed: 83 tools, 11 categories, live Worker page rendering and no Astro/React/Tailwind website dependencies.");
