import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { build as bundleJavaScript } from "esbuild";
import { SEO_MAP } from "../worker/seo-all.js";

const SITE="https://tools.nexaurenstory.com";
const dist=join(process.cwd(),"dist");
const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
const put=async(path,content)=>{await mkdir(join(path,".."),{recursive:true});await writeFile(path,content,"utf8");};

await rm(dist,{recursive:true,force:true});
await cp("public",dist,{recursive:true});
// Retired products remain in Git for history, but are no longer part of production output.
for(const retired of ["apps","pt/apps","discover"])await rm(join(dist,retired),{recursive:true,force:true});
for(const retired of ["tools","pt/tools"])await rm(join(dist,retired),{recursive:true,force:true});
// Preserve the independently authenticated dynamic QR workspace as a static Worker bypass.
for(const [source,target] of [
  ["public/tools/dynamic-qr-code-generator-free","tools/dynamic-qr-code-generator-free"],
  ["public/pt/tools/dynamic-qr-code-generator-free","pt/tools/dynamic-qr-code-generator-free"]
]){
  await cp(source,join(dist,target),{recursive:true});
}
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

await cp("node_modules/jszip/dist/jszip.min.js",join(vendor,"jszip.min.js"));
await cp("node_modules/wasm-feature-detect",join(vendor,"wasm-feature-detect"),{recursive:true});
await mkdir(join(vendor,"codecs"),{recursive:true});
for(const name of ["webp","jpeg","oxipng","resize","avif","png"]){
  await cp(join("node_modules","@jsquash",name),join(vendor,"codecs",name),{recursive:true});
}
await cp(join("node_modules","@discourse","heic"),join(vendor,"codecs","heic"),{recursive:true});
await mkdir(join(dist,"data"),{recursive:true});
await put(join(dist,"data","activeTools.json"),JSON.stringify(active));

const languages=[
  {code:"en",prefix:""},
  {code:"pt",prefix:"/pt"},
  {code:"es",prefix:"/es"},
  {code:"fr",prefix:"/fr"},
  {code:"de",prefix:"/de"}
];
const routes=new Set(["/","/pt/"]);
for(const language of languages){
  routes.add(language.prefix+"/tools/");
  for(const category of active.categories)routes.add(language.prefix+"/tools/"+category.id+"/");
  for(const tool of active.tools)routes.add(language.prefix+tool.path+"/");
  for(const slug of ["about","contact","privacy","terms","cookies","faq","story","legal-notice"])routes.add(language.prefix+"/"+slug+"/");
}
routes.add("/tools/dynamic-qr-code-generator-free/");
routes.add("/pt/tools/dynamic-qr-code-generator-free/");

const staticSeoBySlug={
  index:{
    en:["107 Free Online Tools for QR, PDF, Images & More | Nexauren","Use 107 free online tools for QR codes, PDFs, images, audio, text, coding, colors and calculations. Search by task and work in your browser."],
    pt:["107 Ferramentas Online Grátis para QR, PDF e Imagens | Nexauren","Usa 107 ferramentas online grátis para QR Codes, PDF, imagens, áudio, texto e cálculos. Pesquisa por tarefa e trabalha no navegador."]
  },
  tools:{
    en:["Free Online Tools for QR Codes, Developer Tasks, PDF & Images | Nexauren","Browse 107 browser-based tools for PDF, image editing, audio processing, QR codes, text, developer tasks, colors and date calculations."],
    pt:["Ferramentas Online Grátis para QR Codes, Programação, PDF e Imagens | Nexauren","Explora 107 ferramentas no navegador para PDF, imagens, áudio, QR Codes, texto, programação, cores e cálculos de datas."]
  },
  "qr-code-generator":{
    en:["Free QR Code Generator Online | Nexauren","Create free QR codes for websites, text, Wi-Fi, email, phone numbers, SMS, contacts and WhatsApp. Customise and download PNG or SVG codes."],
    pt:["Gerador de QR Code Gratuito Online | Nexauren","Cria QR Codes grátis para websites, texto, Wi-Fi, e-mail, telefone, SMS, contactos e WhatsApp. Personaliza e descarrega em PNG ou SVG."]
  },
  "qr-code-scanner":{
    en:["Free QR Code Scanner Online | Nexauren","Scan QR codes online with your camera or an image. Read the decoded content, then copy or open the result safely."],
    pt:["Leitor de QR Code Grátis Online | Nexauren","Lê QR Codes online com a câmara ou através de uma imagem. Descodifica o conteúdo e copia ou abre o resultado com segurança."]
  },
  "dynamic-qr-code-generator-free":{
    en:["Free Dynamic QR Code Generator | Nexauren","Create a dynamic QR code and update its destination later. Manage your QR links securely with a Nexauren account."],
    pt:["Gerador de QR Code Dinâmico Grátis | Nexauren","Cria um QR Code dinâmico e altera o endereço de destino mais tarde. Gere as tuas ligações QR através de uma conta Nexauren."]
  },
  "wifi-qr-code-generator":{
    en:["Free Wi-Fi QR Code Generator | Nexauren","Create a free Wi-Fi QR code so guests can join your network without typing the network name or password."],
    pt:["Gerador de QR Code Wi-Fi Grátis | Nexauren","Cria um QR Code Wi-Fi grátis para que outras pessoas se liguem à tua rede sem escrever o nome ou a palavra-passe."]
  },
  "uid-generator":{
    en:["Free UUID and UID Generator Online | Nexauren","Generate UUID v4, UUID v7, ULID and Nano ID values for software, APIs, databases and testing. Copy identifiers instantly."],
    pt:["Gerador de UUID e UID Grátis Online | Nexauren","Gera identificadores UUID v4, UUID v7, ULID e Nano ID para software, APIs, bases de dados e testes. Copia os resultados."]
  },
  generators:{
    en:["Free Online Generators | Nexauren","Explore free online generators for identifiers, text, QR codes and useful digital resources. Create results directly in your browser."],
    pt:["Geradores Online Grátis | Nexauren","Explora geradores online grátis para identificadores, texto, QR Codes e outros recursos digitais. Cria resultados diretamente no navegador."]
  },
  qr:{
    en:["Free QR Code Tools Online | Nexauren","Create, scan and manage QR codes with free online QR tools. Generate website, Wi-Fi, contact and other QR codes in your browser."],
    pt:["Ferramentas de QR Code Grátis Online | Nexauren","Cria, lê e gere códigos QR com ferramentas online grátis. Gera QR Codes para websites, Wi-Fi, contactos e outras utilizações."]
  }
};
function applyStaticSeo(html,relativePath){
  const clean=relativePath.startsWith("pt/")?relativePath.slice(3):relativePath;
  const parts=clean.split("/");
  const slug=parts.length>1?parts[parts.length-2]:"index";
  const lang=html.includes('<html lang="pt-PT"')?"pt":"en";
  const friendlySlug=slug.split("-").map(word=>word?word[0].toUpperCase()+word.slice(1):"").join(" ");
  const generic=lang==="pt"
    ? [slug==="index"?"Ferramentas Online Grátis | Nexauren":friendlySlug+" Grátis Online | Nexauren","Utiliza esta ferramenta online grátis da Nexauren para realizar tarefas digitais diretamente no navegador, sem instalar software."]
    : [slug==="index"?"Free Online Tools | Nexauren":"Free "+friendlySlug+" Online Tool | Nexauren","Use this free Nexauren online tool for practical digital tasks. Get started in your browser without installing software."]
  const mapped=SEO_MAP.tools[slug]?.[lang]||SEO_MAP.categories[slug]?.[lang];
  const data=mapped?[mapped.title,mapped.description]:staticSeoBySlug[slug]?.[lang];
  if(!data&&!clean.startsWith("tools/"))return html;
  const [title,description]=data||generic;
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const titleStart=html.indexOf("<title>");
  const titleEnd=titleStart>=0?html.indexOf("</title>",titleStart):-1;
  if(titleStart>=0&&titleEnd>=0)html=html.slice(0,titleStart)+"<title>"+esc(title)+"</title>"+html.slice(titleEnd+8);
  const routePath=relativePath==="index.html"?"/":"/"+relativePath.replace(/index\.html$/,"");
  const isPortuguese=relativePath.startsWith("pt/");
  const englishPath=isPortuguese?(routePath.slice(3)||"/"):routePath;
  const portuguesePath=isPortuguese?routePath:"/pt"+routePath;
  const canonical=SITE+routePath;
  const alternateEn=SITE+englishPath;
  const alternatePt=SITE+portuguesePath;
  html=html.replace(/<link rel="canonical" href="[^"]*">/i,'<link rel="canonical" href="'+canonical+'">');
  html=html.replace(/<link rel="alternate" hreflang="en" href="[^"]*">/i,'<link rel="alternate" hreflang="en" href="'+alternateEn+'">');
  html=html.replace(/<link rel="alternate" hreflang="pt-PT" href="[^"]*">/i,'<link rel="alternate" hreflang="pt-PT" href="'+alternatePt+'">');
  html=html.replace(/<link rel="alternate" hreflang="x-default" href="[^"]*">/i,'<link rel="alternate" hreflang="x-default" href="'+alternateEn+'">');
  const replaceMeta=(attribute,name,content)=>{
    const needle='<meta '+attribute+'="'+name+'"';
    const index=html.toLowerCase().indexOf(needle.toLowerCase());
    if(index<0)return;
    const end=html.indexOf(">",index);
    if(end>=0)html=html.slice(0,index)+'<meta '+attribute+'="'+name+'" content="'+esc(content)+'">'+html.slice(end+1);
  };
  replaceMeta("name","description",description);
  replaceMeta("property","og:url",canonical);
  replaceMeta("property","og:title",title);
  replaceMeta("property","og:description",description);
  replaceMeta("name","twitter:title",title);
  replaceMeta("name","twitter:description",description);
  const marker='<script type="application/ld+json">';
  const schemaStart=html.indexOf(marker);
  const schemaEnd=schemaStart>=0?html.indexOf("</script>",schemaStart):-1;
  if(schemaStart>=0&&schemaEnd>=0){
    try{
      const raw=html.slice(schemaStart+marker.length,schemaEnd);
      const schema=JSON.parse(raw),nodes=Array.isArray(schema["@graph"])?schema["@graph"]:[schema];
      for(const node of nodes){
        if(["WebPage","SoftwareApplication","WebApplication","CollectionPage"].includes(node["@type"])){
          node.name=title;node.description=description;
          if(node["@type"]==="WebPage"){node.url=canonical;node["@id"]=canonical+"#webpage";node.inLanguage=lang==="pt"?"pt-PT":"en";}
        }
        if(node["@type"]==="BreadcrumbList"&&Array.isArray(node.itemListElement)){
          for(const item of node.itemListElement){
            if(typeof item.item==="string"&&item.item.startsWith("https://nexaurenstory.com/")){
              const url=new URL(item.item);item.item=SITE+url.pathname.replace(/\/?$/,"/");
            }
          }
        }
      }
      html=html.slice(0,schemaStart)+marker+JSON.stringify(schema)+"</script>"+html.slice(schemaEnd+9);
    }catch{}
  }
  if(!html.includes('property="og:image:alt"'))html=html.replace("</head>",'<meta property="og:image:alt" content="'+esc(lang==="pt"?"Pré-visualização da Nexauren — ferramentas online grátis":"Nexauren — free online tools preview")+'"></head>');
  if(!html.includes('name="twitter:image:alt"'))html=html.replace("</head>",'<meta name="twitter:image:alt" content="'+esc(lang==="pt"?"Nexauren Tools — ferramentas grátis":"Nexauren Tools — free tools")+'"></head>');
  return html;
}
const topToolEn={
  "image-compressor":["Free Image Compressor","Compress JPG, PNG, WebP, AVIF and HEIC/HEIF images in your browser."],
  "pdf-compressor":["Free PDF Compressor","Reduce PDF file size while keeping the original unchanged."],
  "pdf-merger":["Merge PDF Files Online","Combine multiple PDF documents into one file."],
  "pdf-splitter":["Split PDF and Extract Pages","Extract selected pages or ranges from a PDF."],
  "qr-code-generator":["Free QR Code Generator","Create QR codes for websites, text and contacts."],
  "qr-code-scanner":["QR Code Scanner Online","Read QR codes with your camera or an image."],
  "wifi-qr-code-generator":["Wi-Fi QR Code Generator","Share Wi-Fi access with one scannable code."],
  "text-word-counter":["Word Counter Online","Count words, characters, lines and paragraphs."],
  "json-formatter":["JSON Formatter and Validator","Format JSON and find syntax errors."],
  "password-generator":["Secure Password Generator","Generate strong random passwords on your device."]
};
const topToolCategoryEn={image:"Image",pdf:"PDF",qr:"QR Codes",text:"Text",converters:"Converters",generators:"Generators",calculators:"Calculators",developer:"Developer",audio:"Audio",colors:"Colors",dates:"Date & Time"};

function inlineIcon(category,id=""){
  const key=({
    "qr-code-scanner":"scan","qr-whatsapp-generator":"chat","qr-email-generator":"mail",
    "qr-vcard-generator":"contact","qr-location-generator":"pin","bulk-qr-code-generator":"grid",
    "json-formatter":"code","json-minifier":"code","json-validator":"check-code",
    "jwt-decoder":"shield","regex-tester":"search","timestamp-converter":"clock",
    "url-parser":"link","html-escape":"brackets","css-minifier":"brackets",
    "csv-validator":"table","percentage-calculator":"percent","percentage-change":"trend",
    "uuid-generator":"spark","lorem-generator":"text"
  })[id]||category||"tools";
  const icons={
    image:'<rect x="3" y="3.5" width="18" height="17" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>',
    pdf:'<path d="M7 3.5h7l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V5a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M14 3.5V9h5M8 14h8M8 17h6"/>',
    qr:'<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h3v3h-3zM20.5 14v2.5M17 20.5h3.5M14 20.5v-1"/>',
    text:'<path d="M4 6h16M4 12h11M4 18h14"/>',
    developer:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    generators:'<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z"/>',
    converters:'<path d="M4 8h15l-3.5-3.5M20 16H5l3.5 3.5"/>',
    calculators:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8v3H8zM8 14h2M14 14h2M8 17.5h2M14 17.5h2"/>',
    scan:'<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M7 12h10"/>',
    chat:'<path d="M20.5 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20l1.2-4.7A8.5 8.5 0 1 1 20.5 11.5Z"/>',
    mail:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
    contact:'<circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 8h5M16 12h5"/>',
    pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/>',
    grid:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    code:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>',
    "check-code":'<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/><path d="m9 19 2 2 5-5"/>',
    shield:'<path d="M12 3 20 6v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-3Z"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    link:'<path d="M10 13a5 5 0 0 0 7.1 0l2-2A5 5 0 0 0 12 3.9"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2A5 5 0 0 0 12 20.1"/>',
    brackets:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16M15 4v16"/>',
    percent:'<path d="m7 17 10-10"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
    trend:'<path d="M4 17 10 11l4 4 6-8"/><path d="M14 7h6v6"/>',
    spark:'<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>',
    audio:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    colors:'<path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.4-3.4 1.5 1.5 0 0 1 1.1-2.6H18a3 3 0 0 0 3-3c0-5-4-9-9-9Z"/><circle cx="7.5" cy="10" r="1"/><circle cx="11" cy="7" r="1"/><circle cx="16" cy="9" r="1"/>',
    dates:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3M8 17h7"/>',
    tools:'<path d="M14 6 18 2l4 4-4 4M3 21l9-9M8 4l4 4-4 4-4-4z"/>'
  };
  return '<svg class="nx-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[key]||icons.tools)+'</svg>';
}

function renderHomeTools(lang){
  const pt=lang==="pt";
  const top=active.tools.filter(tool=>Number.isInteger(Number(tool.priority))&&Number(tool.priority)>0).sort((a,b)=>Number(a.priority)-Number(b.priority)).slice(0,10);
  if(top.length!==10||top.some((tool,index)=>Number(tool.priority)!==index+1))throw new Error("The homepage Top 10 is incomplete.");
  const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const categoryLabel=tool=>pt?(active.categories.find(item=>item.id===tool.category)?.name||"Ferramentas"):(topToolCategoryEn[tool.category]||"Tools");
  const cards=top.map(tool=>{
    const entry=topToolEn[tool.id];
    const name=pt?tool.name:(entry?.[0]||tool.name);
    const description=pt?tool.description:(entry?.[1]||tool.description);
    const href=(pt?"/pt":"")+tool.path+"/";
    return '<a class="nr-popular-card" href="'+esc(href)+'"><span class="nr-popular-icon">'+inlineIcon(tool.category,tool.id)+'</span><span class="nr-popular-copy"><b>'+esc(name)+'</b><small>'+esc(description)+'</small><em>'+esc(categoryLabel(tool))+' · '+(pt?"GRÁTIS":"FREE")+'</em></span><span class="nr-card-arrow" aria-hidden="true">↗</span></a>';
  }).join("");
  return '<div class="nr-popular-grid" data-home-tools>'+cards+'</div>';
}

function renderHomeCategories(lang){
  const pt=lang==="pt";
  const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const cards=active.categories.map(category=>{
    const tools=active.tools.filter(tool=>tool.category===category.id);
    const name=pt?category.name:(category.name_en||category.id);
    const description=pt?category.description:(category.description_en||category.description||"");
    const href=(pt?"/pt":"")+"/tools/"+category.id+"/";
    const count=String(tools.length).padStart(2,"0")+" "+(pt?"FERRAMENTAS":"TOOLS");
    return '<a class="nr-category-card" href="'+esc(href)+'"><span class="nr-category-icon">'+inlineIcon(category.id)+'</span><span class="nr-category-meta">'+count+'</span><h3>'+esc(name)+'</h3><p>'+esc(description)+'</p><span class="nr-card-arrow" aria-hidden="true">↗</span></a>';
  }).join("");
  return '<div class="nr-category-grid" data-home-categories>'+cards+'</div>';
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
    const enTopPlaceholder='<div class="nr-popular-grid" data-home-tools><div class="nr-home-tools-loading">Loading the essential tools…</div></div>';
    const ptTopPlaceholder='<div class="nr-popular-grid" data-home-tools><div class="nr-home-tools-loading">A carregar as ferramentas essenciais…</div></div>';
    if(rel==="index.html")html=html.replace(enTopPlaceholder,renderHomeTools("en"));
    if(rel==="pt/index.html")html=html.replace(ptTopPlaceholder,renderHomeTools("pt"));
    if(rel==="index.html")html=html.replace('<div class="nr-category-grid" data-home-categories></div>',renderHomeCategories("en"));
    if(rel==="pt/index.html")html=html.replace('<div class="nr-category-grid" data-home-categories></div>',renderHomeCategories("pt"));
    html=html.replaceAll("https://nexaurenstory.com","https://tools.nexaurenstory.com");
    const isPortuguese=html.includes('<html lang="pt-PT"');
    html=html.replace(/<meta name="theme-color" content="[^"]*">/i,'<meta name="theme-color" content="#0B8052">');
    if(!html.includes('name="theme-color"'))html=html.replace("</head>",'<meta name="theme-color" content="#0B8052">\n</head>');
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
    html=html.replace(/<link rel="stylesheet" href="\/(?:site-static|site-enhancements|home-redesign|qr-theme)\.css">/g,"");
    if(!html.includes('href="/studio.css"'))html=html.replace("</head>",'<link rel="stylesheet" href="/studio.css">\n</head>');
    html=html.replaceAll('href="/studio.css"','href="/studio.css?v=20261210-homefix"');
    html=html.replace(/<script[^>]+src="\/(?:home-tools|account|language-sync)\.js"[^>]*><\/script>/g,"");
    html=html.replace(/<script\b(?=[^>]*pagead2\.googlesyndication\.com)[^>]*>\s*<\/script>/g,"");
    if(!html.includes('src="/site-static.js"'))html=html.replace("</body>",'<script src="/site-static.js" defer></script>\n</body>');
    if(!html.includes('src="/analytics-consent.js"'))html=html.replace("</body>",'<script src="/analytics-consent.js" defer></script>\n</body>');
    await writeFile(path,html,"utf8");
  }
}
await walk(dist);

for(const [file,language] of [["index.html","en"],["pt/index.html","pt"]]){
  const html=await readFile(join(dist,file),"utf8");
  const cards=(html.match(/class="nr-category-card"/g)||[]).length;
  if(cards!==active.categories.length)throw new Error(language+" homepage has "+cards+" category cards; expected "+active.categories.length+".");
  if(!html.includes("studio.css?v=20261210-homefix"))throw new Error(language+" homepage stylesheet cache version is missing.");
  for(const category of active.categories){
    const prefix=language==="pt"?"/pt":"";
    if(!html.includes('href="'+prefix+'/tools/'+category.id+'/'))throw new Error(language+" homepage is missing category link "+category.id+".");
  }
}


const notFound='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0B8052"><meta name="robots" content="noindex"><title>Page not found | Nexauren</title><link rel="icon" href="/nexauren-symbol.svg" type="image/svg+xml"><link rel="stylesheet" href="/studio.css"></head><body><main class="not-found"><img src="/nexauren-symbol.svg" alt="Nexauren"><h1>We can’t find that page.</h1><p>It may have moved or the address may be incorrect.</p><a class="primary-button" href="/">Return home</a></main></body></html>';
await put(join(dist,"404.html"),notFound);
const localePrefix=[
  {code:"en",hreflang:"en",prefix:""},
  {code:"pt",hreflang:"pt-PT",prefix:"/pt"},
  {code:"es",hreflang:"es",prefix:"/es"},
  {code:"fr",hreflang:"fr",prefix:"/fr"},
  {code:"de",hreflang:"de",prefix:"/de"}
];
function localeForRoute(route){
  const match=route.match(/^\/(pt|es|fr|de)(?=\/)/);
  return match?.[1]||"en";
}
function routeWithoutLocale(route){
  return route.replace(/^\/(?:pt|es|fr|de)(?=\/)/,"")||"/";
}
const sitemap=[...routes].sort().map(route=>{
  const locale=localeForRoute(route);
  const localPath=routeWithoutLocale(route);
  const dynamicQr=localPath==="/tools/dynamic-qr-code-generator-free/";
  const homepage=localPath==="/";
  const available=(dynamicQr||homepage)?localePrefix.filter(item=>["en","pt"].includes(item.code)):localePrefix;
  const alternates=available.map(item=>
    '<xhtml:link rel="alternate" hreflang="'+item.hreflang+'" href="'+SITE+item.prefix+localPath+'"/>'
  ).join("");
  return '  <url><loc>'+SITE+route+'</loc>'+alternates+
    '<xhtml:link rel="alternate" hreflang="x-default" href="'+SITE+localPath+'"/>'+
    '</url>';
}).join("\n");
await put(join(dist,"sitemap.xml"),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+sitemap+'\n</urlset>\n');

const robotsText=[
  "User-agent: *",
  "Allow: /",
  "Disallow: /account/",
  "Disallow: /pt/account/",
  "Disallow: /es/account/",
  "Disallow: /fr/account/",
  "Disallow: /de/account/",
  "Disallow: /api/",
  "Disallow: /r/",
  "",
  "Sitemap: "+SITE+"/sitemap.xml",
  ""
].join("\n");
await put(join(dist,"robots.txt"),robotsText);
const redirects=await readFile(join(dist,"_redirects"),"utf8").catch(()=>"");
if(!redirects.includes("https://www.nexaurenstory.com/"))await put(join(dist,"_redirects"),redirects+"\n/blog https://www.nexaurenstory.com/ 301\n/blog/* https://www.nexaurenstory.com/ 301\n");
console.log("Prepared dynamic Worker assets:",active.tools.length,"tools,",active.categories.length,"categories,",routes.size,"canonical routes; generated HTML pages are rendered by worker.js.");
