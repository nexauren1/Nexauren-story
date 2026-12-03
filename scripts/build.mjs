import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { build as bundleJavaScript } from "esbuild";

const SITE="https://nexaurenstory.com";
const dist=join(process.cwd(),"dist");
const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
const put=async(path,content)=>{await mkdir(join(path,".."),{recursive:true});await writeFile(path,content,"utf8");};

await rm(dist,{recursive:true,force:true});
await cp("public",dist,{recursive:true});
const vendor=join(dist,"vendor");
await mkdir(vendor,{recursive:true});
await bundleJavaScript({
  entryPoints:["node_modules/qrcode/lib/browser.js"],
  outfile:join(vendor,"qrcode.min.js"),
  bundle:true,
  minify:true,
  format:"iife",
  globalName:"QRCode",
  platform:"browser",
  target:["es2018"],
  legalComments:"none"
});
for(const [source,name] of [
  ["node_modules/jsqr/dist/jsQR.js","jsQR.js"],
  ["node_modules/pdf-lib/dist/pdf-lib.min.js","pdf-lib.min.js"],
  ["node_modules/pdfjs-dist/build/pdf.mjs","pdf.mjs"],
  ["node_modules/pdfjs-dist/build/pdf.worker.mjs","pdf.worker.mjs"]
]){
  await cp(source,join(vendor,name));
}

await mkdir(join(dist,"data"),{recursive:true});
await put(join(dist,"data","activeTools.json"),JSON.stringify(active));
await cp("data/discover",join(dist,"data","discover"),{recursive:true});

const apps=["image-tools","pdf-max","qr-studio","archiver","music-player"];
const customTools=["dynamic-qr-code-generator-free","qr-code-generator","qr-code-scanner","uid-generator","wifi-qr-code-generator"];
const routes=new Set(["/","/pt/","/tools/","/pt/tools/","/apps/","/pt/apps/","/account/","/pt/account/","/discover/","/pt/discover/"]);
for(const category of active.categories){
  routes.add("/tools/"+category.id+"/");
  routes.add("/pt/tools/"+category.id+"/");
}
for(const tool of active.tools){
  routes.add(tool.path+"/");
  routes.add("/pt"+tool.path+"/");
}
for(const slug of apps){
  routes.add("/apps/"+slug+"/");
  routes.add("/pt/apps/"+slug+"/");
}
for(const slug of ["about","contact","privacy","terms","cookies","faq","story","app-development","legal-notice"]){
  routes.add("/"+slug+"/");
  routes.add("/pt/"+slug+"/");
}

async function walk(folder){
  for(const entry of await readdir(folder,{withFileTypes:true})){
    const path=join(folder,entry.name);
    if(entry.isDirectory()){await walk(path);continue;}
    if(!entry.isFile()||!entry.name.toLowerCase().endsWith(".html"))continue;
    const rel=relative(dist,path).split(sep).join("/");
    if(rel==="r/index.html")continue;
    let html=await readFile(path,"utf8");
    const isPortuguese=html.includes('<html lang="pt-PT"');
    html=html.replace(/<meta name="theme-color" content="[^"]*">/i,'<meta name="theme-color" content="#176DE5">');
    if(!html.includes('name="theme-color"'))html=html.replace("</head>",'<meta name="theme-color" content="#176DE5">\n</head>');
    html=html.replaceAll('<link rel="icon" href="/favicon.png" type="image/png">',"");
    html=html.replaceAll('<link rel="icon" href="/favicon.svg" type="image/svg+xml">',"");
    if(!html.includes('href="/nexauren-symbol.svg"'))html=html.replace("</head>",'<link rel="icon" href="/nexauren-symbol.svg" type="image/svg+xml">\n</head>');
    html=html.replaceAll("https://nexaurenstory.com/favicon.svg","https://nexaurenstory.com/nexauren-symbol.svg");
    html=html
      .replaceAll("https://cdn.jsdelivr.net/npm/qrcode@1.5.4/build/qrcode.min.js","/vendor/qrcode.min.js")
      .replaceAll("https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js","/vendor/jsQR.min.js");

    if(isPortuguese){
      const localizedRoutes=[["/about","/pt/about/"],["/contact","/pt/contact/"],["/privacy","/pt/privacy/"],["/terms","/pt/terms/"],["/account","/pt/account/"],["/legal-notice","/pt/legal-notice/"]];
      for(const [from,to] of localizedRoutes){
        html=html.replaceAll('href="'+from+'"','href="'+to+'"').replaceAll('href="'+from+'/"','href="'+to+'"');
      }
      html=html
        .replaceAll('href="/apps">Nexauren Store</a>','href="/pt/apps/">Aplicações</a>')
        .replaceAll('href="/about">Sobre</a>','href="/pt/about/">Sobre</a>')
        .replaceAll('href="/account">Conta</a>','href="/pt/account/">Conta</a>')
        .replaceAll('href="/privacy">Privacidade</a>','href="/pt/privacy/">Privacidade</a>')
        .replaceAll('href="/contact">Contacto</a>','href="/pt/contact/">Contacto</a>')
        .replaceAll('aria-label="Open menu"','aria-label="Abrir menu"')
        .replaceAll('aria-label="Primary navigation"','aria-label="Navegação principal"');
    }
    html=html.replace(/<(span|div) class="(?:nxs-brand-mark|ns-brand-mark|app-brand-mark|nxq-brand-mark)">N\.?<\/\1>/g,'<span class="brand-symbol-wrap"><img src="/nexauren-symbol.svg" alt=""></span>');
    for(const href of ["/site-static.css","/site-enhancements.css"]){
      if(!html.includes('href="'+href+'"'))html=html.replace("</head>",'<link rel="stylesheet" href="'+href+'">\n</head>');
    }
    for(const src of ["/site-static.js","/language-sync.js"]){
      if(!html.includes('src="'+src+'"'))html=html.replace("</body>",'<script src="'+src+'" defer></script>\n</body>');
    }
    if(!html.includes('type="module" src="/account.js"')&&!html.includes('src="/apps.js"')&&!html.includes('src="/qr-tools.js"')&&!html.includes('src="/qr-dynamic.js"')){
      html=html.replace("</body>",'<script type="module" src="/account.js"></script>\n</body>');
    }
    if(!html.includes("pagead2.googlesyndication.com/pagead/js/adsbygoogle.js")){
      html=html.replace("</head>",'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2381605116846917" crossorigin="anonymous"></script>\n</head>');
    }
    await writeFile(path,html,"utf8");
  }
}
await walk(dist);

const notFound='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#176DE5"><meta name="robots" content="noindex"><title>Page not found | Nexauren</title><link rel="icon" href="/nexauren-symbol.svg" type="image/svg+xml"><link rel="stylesheet" href="/site-static.css"><link rel="stylesheet" href="/site-enhancements.css"></head><body><main class="not-found"><img src="/nexauren-symbol.svg" alt="Nexauren"><h1>We can’t find that page.</h1><p>It may have moved or the address may be incorrect.</p><a class="primary-button" href="/">Return home</a></main></body></html>';
await put(join(dist,"404.html"),notFound);
const sitemap=[...routes].sort().map(route=>'  <url><loc>'+SITE+route+'</loc></url>').join("\n");
await put(join(dist,"sitemap.xml"),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemap+'\n</urlset>\n');
await put(join(dist,"robots.txt"),"User-agent: *\nAllow: /\nDisallow: /account/\nDisallow: /pt/account/\nDisallow: /r/\nSitemap: "+SITE+"/sitemap.xml\nSitemap: "+SITE+"/discover/sitemap.xml\n");
const redirects=await readFile(join(dist,"_redirects"),"utf8").catch(()=>"");
if(!redirects.includes("https://www.nexaurenstory.com/"))await put(join(dist,"_redirects"),redirects+"\n/blog https://www.nexaurenstory.com/ 301\n/blog/* https://www.nexaurenstory.com/ 301\n");
console.log("Prepared dynamic Worker assets:",active.tools.length,"tools,",active.categories.length,"categories,",routes.size,"canonical routes; generated HTML pages are rendered by worker.js.");
