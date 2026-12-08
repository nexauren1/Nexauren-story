import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { build as bundleJavaScript } from "esbuild";

const SITE="https://tools.nexaurenstory.com";
const dist=join(process.cwd(),"dist");
const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
const put=async(path,content)=>{await mkdir(join(path,".."),{recursive:true});await writeFile(path,content,"utf8");};

await rm(dist,{recursive:true,force:true});
await cp("public",dist,{recursive:true});
// Retired products remain in Git for history, but are no longer part of production output.
for(const retired of ["apps","pt/apps","discover"])await rm(join(dist,retired),{recursive:true,force:true});
for(const obsolete of ["discover-social.svg","apps.js","store-catalog.js","app-detail.css","image-tools-page.css","home-conversation.css","data/toolCatalog.json"])await rm(join(dist,obsolete),{force:true});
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

const routes=new Set(["/","/pt/","/tools/","/pt/tools/"]);
for(const category of active.categories){
  routes.add("/tools/"+category.id+"/");
  routes.add("/pt/tools/"+category.id+"/");
}
for(const tool of active.tools){
  routes.add(tool.path+"/");
  routes.add("/pt"+tool.path+"/");
}
for(const slug of ["about","contact","privacy","terms","cookies","faq","story","legal-notice"]){
  routes.add("/"+slug+"/");
  routes.add("/pt/"+slug+"/");
}

const staticSeoBySlug={
  index:["Free Online Tools for Everyday Tasks | Nexauren","Use free online tools for PDFs, images, QR codes, text, audio and more. Fast, simple browser-based utilities from Nexauren."],
  tools:["Free Online Tools for Everyday Tasks | Nexauren","Browse free online tools for PDFs, images, QR codes, text, audio, conversions and everyday productivity. No installation required."],
  "qr-code-generator":["Free QR Code Generator | Nexauren","Create QR codes for websites, text, Wi-Fi, email, phone numbers and more. Customise and download QR codes online."],
  "qr-code-scanner":["Free QR Code Scanner | Nexauren","Scan QR codes with your camera or an image. Read the result and copy or open its contents with care."],
  "dynamic-qr-code-generator-free":["Free Dynamic QR Code Generator | Nexauren","Create a dynamic QR code and update its destination later. Manage your QR links with a Nexauren account."],
  "wifi-qr-code-generator":["Free Wi-Fi QR Code Generator | Nexauren","Create a Wi-Fi QR code so guests can connect to your network without typing the password."],
  "uid-generator":["Free UUID and UID Generator | Nexauren","Generate UUID v4, UUID v7, ULID and Nano ID identifiers for software, APIs, databases and testing."],
  generators:["Free Online Generators | Nexauren","Explore practical online generators for identifiers, text, codes and useful digital resources."],
  qr:["Free QR Code Tools | Nexauren","Create, scan and manage QR codes with practical online QR utilities from Nexauren."]
};
function applyStaticSeo(html,relativePath){
  const clean=relativePath.replace(/^pt\//,"");
  const parts=clean.split("/");
  const slug=parts.length>1?parts[parts.length-2]:"index";
  const data=staticSeoBySlug[slug]||[slug==="index"?"Free Online Tools | Nexauren":slug.replaceAll("-"," ").replace(/\b\w/g,c=>c.toUpperCase())+" Online Tool | Nexauren","Use this Nexauren online tool for practical digital tasks. Open the tool in your browser and get started without installing software."];
  const [title,description]=data;
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  html=html.replace(/<title>[\s\S]*?<\/title>/i,"<title>"+esc(title)+"</title>");
  for(const [pattern,attr] of [
    [/<meta name="description" content="[^"]*">/i,'<meta name="description" content="'+esc(description)+'">'],
    [/<meta property="og:title" content="[^"]*">/i,'<meta property="og:title" content="'+esc(title)+'">'],
    [/<meta property="og:description" content="[^"]*">/i,'<meta property="og:description" content="'+esc(description)+'">'],
    [/<meta name="twitter:title" content="[^"]*">/i,'<meta name="twitter:title" content="'+esc(title)+'">'],
    [/<meta name="twitter:description" content="[^"]*">/i,'<meta name="twitter:description" content="'+esc(description)+'">']
  ])html=html.replace(pattern,attr);
  html=html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi,(match,raw)=>{
    try{
      const schema=JSON.parse(raw),nodes=Array.isArray(schema["@graph"])?schema["@graph"]:[schema];
      for(const node of nodes)if(["WebPage","SoftwareApplication","WebApplication","CollectionPage"].includes(node["@type"])){node.name=title;node.description=description;}
      return '<script type="application/ld+json">'+JSON.stringify(schema)+'</script>';
    }catch{return match;}
  });
  return html;
}
async function walk(folder){
  for(const entry of await readdir(folder,{withFileTypes:true})){
    const path=join(folder,entry.name);
    if(entry.isDirectory()){await walk(path);continue;}
    if(!entry.isFile()||!entry.name.toLowerCase().endsWith(".html"))continue;
    const rel=relative(dist,path).split(sep).join("/");
    if(rel==="r/index.html")continue;
    let html=await readFile(path,"utf8");
    html=applyStaticSeo(html,rel);
    html=html.replaceAll("https://nexaurenstory.com","https://tools.nexaurenstory.com");
    const isPortuguese=html.includes('<html lang="pt-PT"');
    html=html.replace(/<meta name="theme-color" content="[^"]*">/i,'<meta name="theme-color" content="#060A1C">');
    if(!html.includes('name="theme-color"'))html=html.replace("</head>",'<meta name="theme-color" content="#060A1C">\n</head>');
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
    if(html.includes("qr-tools.css")&&!html.includes('href="/qr-theme.css"'))html=html.replace("</head>",'<link rel="stylesheet" href="/qr-theme.css"></head>');
    for(const src of ["/site-static.js","/language-sync.js"]){
      if(!html.includes('src="'+src+'"'))html=html.replace("</body>",'<script src="'+src+'" defer></script>\n</body>');
    }
    if(rel!=="index.html"&&rel!=="pt/index.html"&&!html.includes('type="module" src="/account.js"')&&!html.includes('src="/qr-tools.js"')&&!html.includes('src="/qr-dynamic.js"')){
      html=html.replace("</body>",'<script type="module" src="/account.js"></script>\n</body>');
    }
    if(!html.includes("pagead2.googlesyndication.com/pagead/js/adsbygoogle.js")){
      html=html.replace("</head>",'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2381605116846917" crossorigin="anonymous"></script>\n</head>');
    }
    await writeFile(path,html,"utf8");
  }
}
await walk(dist);

const notFound='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#060A1C"><meta name="robots" content="noindex"><title>Page not found | Nexauren</title><link rel="icon" href="/nexauren-symbol.svg" type="image/svg+xml"><link rel="stylesheet" href="/site-static.css"><link rel="stylesheet" href="/site-enhancements.css"></head><body><main class="not-found"><img src="/nexauren-symbol.svg" alt="Nexauren"><h1>We can’t find that page.</h1><p>It may have moved or the address may be incorrect.</p><a class="primary-button" href="/">Return home</a></main></body></html>';
await put(join(dist,"404.html"),notFound);
const sitemap=[...routes].sort().map(route=>'  <url><loc>'+SITE+route+'</loc></url>').join("\n");
await put(join(dist,"sitemap.xml"),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemap+'\n</urlset>\n');
await put(join(dist,"robots.txt"),"User-agent: *\nAllow: /\nDisallow: /account/\nDisallow: /pt/account/\nDisallow: /r/\nDisallow: /api/\nSitemap: "+SITE+"/sitemap.xml\n");
const redirects=await readFile(join(dist,"_redirects"),"utf8").catch(()=>"");
if(!redirects.includes("https://www.nexaurenstory.com/"))await put(join(dist,"_redirects"),redirects+"\n/blog https://www.nexaurenstory.com/ 301\n/blog/* https://www.nexaurenstory.com/ 301\n");
console.log("Prepared dynamic Worker assets:",active.tools.length,"tools,",active.categories.length,"categories,",routes.size,"canonical routes; generated HTML pages are rendered by worker.js.");
