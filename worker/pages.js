import { SEO_MAP } from "./seo-all.js";

function renderSitePageBase(pathname,language,activeCatalog,translations){
  const SITE="https://tools.nexaurenstory.com";
  const esc=(v="")=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const dictionaries=translations||{};
  const en=dictionaries.en||{};
  const english=v=>en[v]||v;
  const localizedText=(lang,value)=>lang==="en"?english(value):lang==="pt"?value:(dictionaries[lang]?.[value]||value);
  const uiText=(lang,englishValue,portugueseValue=englishValue)=>lang==="pt"?portugueseValue:localizedText(lang,englishValue);
  const prefix=lang=>lang==="en"?"":"/"+lang;
  const homePath=lang=>["es","fr","de"].includes(lang)?prefix(lang)+"/tools/":prefix(lang)+"/";
  const supportedLanguages=["en","pt","es","fr","de"];
  const localeCode=lang=>lang==="pt"?"pt-PT":lang==="en"?"en":lang;
  const active=activeCatalog;
  const cats=active.categories,tools=active.tools;
function seoFor(canonical,title,description,lang){
  const pt=lang==="pt",locale=lang;
  let path=new URL(canonical).pathname;
  path=path.replace(/^\/(?:pt|es|fr|de)(?=\/)/,"");
  while(path.length>1&&path.endsWith("/"))path=path.slice(0,-1);
  const parts=path.split("/").filter(Boolean);
  if(parts[0]==="tools"){
    if(parts.length===1)return SEO_MAP.directories?.[lang]||{title,description};
    if(parts.length===2){
      const categorySeo=SEO_MAP.categories[parts[1]]?.[locale];
      if(categorySeo)return {title:categorySeo.title,description:categorySeo.description};
      const tool=tools.find(item=>item.path.split("/").pop()===parts[1]);
      const toolSeo=tool?SEO_MAP.tools[tool.id]?.[locale]:null;
      if(toolSeo)return {title:toolSeo.title,description:toolSeo.description};
    }
  }
  if(parts[0]==="account"){
    const accountTitle=pt?"Nexauren ID | Conta pessoal":"Nexauren ID | Personal account";
    const accountDescription=pt?"Inicia sessão para guardar favoritos e sincronizar a actividade entre dispositivos.":"Sign in to save favourites and synchronise activity across devices.";
    return {title:localizedText(lang,accountTitle),description:localizedText(lang,accountDescription),noIndex:true};
  }
  return {title:localizedText(lang,title),description:localizedText(lang,description)};
}
function head(title,desc,canonical,lang){
  const locale=localeCode(lang);
  const ogLocales={en:"en_US",pt:"pt_PT",es:"es_ES",fr:"fr_FR",de:"de_DE"};
  const ogLocale=ogLocales[lang]||"en_US";
  const ogAlternateTags=Object.entries(ogLocales).filter(([code])=>code!==lang).map(([,value])=>'<meta property="og:locale:alternate" content="'+value+'">').join("");
  const seo=seoFor(canonical,title,desc,lang);
  const localPath=new URL(canonical).pathname.replace(/^\/(?:pt|es|fr|de)(?=\/)/,"")||"/";
  const alternateLinks=[["en","en"],["pt","pt-PT"],["es","es"],["fr","fr"],["de","de"]]
    .map(([code,hrefLang])=>'<link rel="alternate" hreflang="'+hrefLang+'" href="'+SITE+prefix(code)+localPath+'">').join("");
  const xDefault='<link rel="alternate" hreflang="x-default" href="'+SITE+localPath+'">';
  const robots=seo.noIndex?"noindex,nofollow":"index,follow,max-image-preview:large";
  const localParts=localPath.split("/").filter(Boolean);
  const crumbs=[];
  const localizedHome=homePath(lang);
  const localizedDirectory=prefix(lang)+"/tools/";
  const localizedHomeIsDirectory=["es","fr","de"].includes(lang);
  if(localizedHomeIsDirectory){
    crumbs.push({name:lang==="es"?"Herramientas":lang==="fr"?"Outils":"Werkzeuge",item:SITE+localizedDirectory});
  }else{
    crumbs.push({name:lang==="pt"?"Início":"Home",item:SITE+localizedHome});
    if(localPath==="/tools"||localPath.startsWith("/tools/"))crumbs.push({name:lang==="pt"?"Ferramentas":"Tools",item:SITE+localizedDirectory});
  }
  if(localParts[0]==="tools"&&localParts.length>=2){
    const category=cats.find(item=>item.id===localParts[1]);
    const tool=tools.find(item=>item.path==="/tools/"+localParts[1]);
    if(category)crumbs.push({name:catName(category,lang),item:canonical});
    else if(tool){
      const categoryEntry=cats.find(item=>item.id===tool.category);
      if(categoryEntry)crumbs.push({name:catName(categoryEntry,lang),item:SITE+prefix(lang)+"/tools/"+categoryEntry.id+"/"});
      crumbs.push({name:toolName(tool,lang),item:canonical});
    }
  }else if(!localizedHomeIsDirectory&&localParts.length&&localParts[0]!=="tools"){
    crumbs.push({name:seo.title,item:canonical});
  }
  const graph=[{"@type":"WebPage","@id":canonical+"#webpage","name":seo.title,"description":seo.description,"url":canonical,"inLanguage":locale,"isPartOf":{"@type":"WebSite","name":"Nexauren","url":SITE+"/","inLanguage":["en","pt-PT","es","fr","de"]}}];
  if(crumbs.length)graph.push({"@type":"BreadcrumbList","@id":canonical+"#breadcrumb","itemListElement":crumbs.map((item,index)=>({"@type":"ListItem","position":index+1,"name":item.name,"item":item.item}))});
  const schema=JSON.stringify({"@context":"https://schema.org","@graph":graph});
  return '<!doctype html><html lang="'+locale+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0B8052"><meta name="description" content="'+esc(seo.description)+'"><meta name="robots" content="'+robots+'"><meta name="author" content="Nexauren"><link rel="canonical" href="'+canonical+'">'+alternateLinks+xDefault+'<link rel="icon" href="/nexauren-symbol.svg" type="image/svg+xml"><link rel="stylesheet" href="/studio.css"><link rel="stylesheet" href="/nexauren-experience.css"><script type="importmap">{"imports":{"wasm-feature-detect":"/vendor/wasm-feature-detect/dist/esm/index.js"}}</script><meta property="og:type" content="website"><meta property="og:site_name" content="Nexauren"><meta property="og:locale" content="'+ogLocale+'">'+ogAlternateTags+'<meta property="og:title" content="'+esc(seo.title)+'"><meta property="og:description" content="'+esc(seo.description)+'"><meta property="og:url" content="'+canonical+'"><meta property="og:image" content="'+SITE+'/og-cover.png"><meta property="og:image:alt" content="'+esc(seo.title)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+esc(seo.title)+'"><meta name="twitter:description" content="'+esc(seo.description)+'"><meta name="twitter:image" content="'+SITE+'/og-cover.png"><meta name="twitter:image:alt" content="'+esc(seo.title)+'"><title>'+esc(seo.title)+'</title><script type="application/ld+json">'+schema.replace(/</g,"\\u003c")+'</script></head>';
}
function networkLinks(lang){
 const pt=lang==="pt";
 const items=[
  ["https://nexaurenstory.com/",pt?"Hub Nexauren":"Nexauren Hub"],
  ["https://tools.nexaurenstory.com/",pt?"Ferramentas Online":"Online Tools"],
  ["https://business.nexaurenstory.com/","Business Studio"],
  ["https://artist.nexaurenstory.com/","Nexauren Artist"],
  ["https://discover.nexaurenstory.com/",pt?"Discover (em pausa)":"Discover (paused)"],
  ["https://marketplace.nexaurenstory.com/","Marketplace"],
  ["https://www.nexaurenstory.com/",pt?"Blog em Inglês":"English Blog"],
  ["https://pt.nexaurenstory.com/",pt?"Blog em Português":"Portuguese Blog"]
 ];
 return items.map(([href,label])=>'<a href="'+href+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>').join("");
}
function header(lang,current,alternate){
 const pt=lang==="pt",p=prefix(lang);
 const words={
  home:uiText(lang,"Home","Início"),tools:uiText(lang,"Tools","Ferramentas"),about:uiText(lang,"About","Sobre"),
  contact:uiText(lang,"Contact","Contacto"),news:"Blog",network:uiText(lang,"Nexauren network","Ecossistema Nexauren"),
  language:uiText(lang,"Website language","Idioma do site"),skip:uiText(lang,"Skip to content","Saltar para o conteúdo"),
  menu:uiText(lang,"Open menu","Abrir menu")
 };
 const home=homePath(lang),toolsHref=p+"/tools/",blogHref=pt?"https://pt.nexaurenstory.com/":"https://www.nexaurenstory.com/";
 const links=networkLinks(lang);
 const select='<label class="language-select-wrap"><span class="sr-only">'+words.language+'</span><select class="language-select" data-language-switch aria-label="'+words.language+'" data-current-language="'+lang+'">'+
  [["en","English"],["pt","Português"],["es","Español"],["fr","Français"],["de","Deutsch"]].map(([code,label])=>'<option value="'+code+'"'+(code===lang?" selected":"")+'>'+label+'</option>').join("")+'</select></label>';
 return '<a class="skip-link" href="#main">'+words.skip+'</a><div class="site-shell"><header class="site-header"><a class="brand" href="'+home+'"><img src="/nexauren-symbol.svg" alt=""><span>Nexauren</span></a><nav class="desktop-nav"><a href="'+home+'" '+(current==="home"?'aria-current="page"':"")+'>'+words.home+'</a><a href="'+toolsHref+'" '+(current==="tools"?'aria-current="page"':"")+'>'+words.tools+'</a><a href="'+blogHref+'" rel="noopener noreferrer">'+words.news+'</a><details class="nx-network-menu"><summary>'+words.network+' ▾</summary><div class="nx-network-panel">'+links+'</div></details><a href="'+p+'/about/">'+words.about+'</a><a href="'+p+'/contact/">'+words.contact+'</a></nav><div class="header-actions">'+select+'<button class="menu-toggle" data-menu-toggle type="button" aria-expanded="false" aria-label="'+words.menu+'"><span></span><span></span><span></span></button></div></header><nav class="mobile-nav" data-mobile-menu><a href="'+home+'">'+words.home+'</a><a href="'+toolsHref+'">'+words.tools+'</a><a href="'+blogHref+'" rel="noopener noreferrer">'+words.news+'</a><div class="nx-mobile-network-title">'+words.network+'</div>'+links+'<a href="'+p+'/about/">'+words.about+'</a><a href="'+p+'/contact/">'+words.contact+'</a>'+select+'</nav>';
}
function footer(lang){
 const pt=lang==="pt",p=prefix(lang),blogHref=pt?"https://pt.nexaurenstory.com/":"https://www.nexaurenstory.com/";
 return '<footer class="site-footer"><div class="footer-brand"><img src="/nexauren-symbol.svg" alt=""><div><b>Nexauren</b><span>'+uiText(lang,"Useful digital tools, without the clutter.","Ferramentas digitais úteis, sem complicar.")+'</span></div></div><nav><a href="'+p+'/tools/">'+uiText(lang,"Tools","Ferramentas")+'</a><a href="'+blogHref+'" rel="noopener noreferrer">'+uiText(lang,"Blog","Blog")+'</a><a href="https://nexaurenstory.com/" rel="noopener noreferrer">'+uiText(lang,"Nexauren Hub","Hub Nexauren")+'</a><a href="https://business.nexaurenstory.com/" rel="noopener noreferrer">Business Studio</a><a href="https://artist.nexaurenstory.com/" rel="noopener noreferrer">Nexauren Artist</a><a href="https://marketplace.nexaurenstory.com/" rel="noopener noreferrer">Marketplace</a><a href="https://www.nexaurenstory.com/" rel="noopener noreferrer">Blog EN</a><a href="https://pt.nexaurenstory.com/" rel="noopener noreferrer">Blog PT</a><a href="'+p+'/about/">'+uiText(lang,"About","Sobre")+'</a><a href="'+p+'/contact/">'+uiText(lang,"Contact","Contacto")+'</a><a href="'+p+'/faq/">FAQ</a><a href="'+p+'/privacy/">'+uiText(lang,"Privacy","Privacidade")+'</a><a href="'+p+'/terms/">'+uiText(lang,"Terms","Termos")+'</a></nav><div class="tools-cafe-partner" style="display:flex;justify-content:center;align-items:center;margin:18px 0 0;"><a href="https://tools.cafe" target="_blank" rel="noopener"><img src="https://tools.cafe/b/dark.svg" alt="Featured on tools.cafe" width="256" height="80" style="display:block;max-width:100%;height:auto;"></a></div><small>© 2026 Nexauren. '+uiText(lang,"All rights reserved.","Todos os direitos reservados.")+'</small></footer></div><script src="/site-static.js" defer></script><script src="/analytics-consent.js" defer></script></body></html>';
}
function localized(source,lang){return lang==="en"?(english(source)):lang==="pt"?source:(dictionaries[lang]?.[source]||source);}
function catName(cat,lang){return lang==="en"?(cat.name_en||english(cat.name)):localized(cat.name,lang);}
function toolName(tool,lang){return lang==="en"?(tool.name_en||english(tool.name)):localized(tool.name,lang);}
function toolDesc(tool,lang){return lang==="en"?(tool.description_en||english(tool.description)):localized(tool.description,lang);}

function iconMarkup(category,id=""){
 const key=({
  "favicon-generator":"spark","qr-code-scanner":"scan","qr-whatsapp-generator":"whatsapp","qr-email-generator":"mail","qr-vcard-generator":"contact","qr-location-generator":"location","bulk-qr-code-generator":"grid",
  "json-formatter":"code","json-minifier":"code","json-validator":"check-code","jwt-decoder":"shield","regex-tester":"search","timestamp-converter":"clock","url-parser":"link","html-escape":"brackets","css-minifier":"brackets","csv-validator":"table","percentage-calculator":"percent","percentage-change":"trend","uuid-generator":"spark","lorem-generator":"text-lines", "audio-cutter":"audio","audio-normalizer":"audio","audio-trim-silence":"audio","audio-volume":"audio","audio-fade-in":"audio","audio-fade-out":"audio","audio-reverse":"audio","audio-speed":"audio","audio-mono":"audio","audio-info":"audio", "hex-to-rgb":"colors","rgb-to-hex":"colors","contrast-checker":"colors","complementary-color":"colors","analogous-palette":"colors","gradient-css":"colors","color-mixer":"colors","random-color":"colors","alpha-color":"colors","text-color-picker":"colors", "date-difference":"dates","date-add-days":"dates","date-subtract-days":"dates","date-to-iso":"dates","unix-time":"dates","age-calculator":"dates","weekday-finder":"dates","days-in-month":"dates","iso-week":"dates","time-converter":"dates"
 })[id]||category||"tools";
 const paths={
 image:'<rect x="3" y="3.5" width="18" height="17" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>',
 pdf:'<path d="M7 3.5h7l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V5a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M14 3.5V9h5M8 14h8M8 17h6"/>',
 qr:'<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h3v3h-3zM20.5 14v2.5M17 20.5h3.5M14 20.5v-1"/>',
 text:'<path d="M4 6h16M4 12h11M4 18h14"/>',
 developer:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
 generators:'<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z"/>',
 converters:'<path d="M4 8h15l-3.5-3.5M20 16H5l3.5 3.5"/>',
 calculators:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8v3H8zM8 14h2M14 14h2M8 17.5h2M14 17.5h2"/>',
 scan:'<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M7 12h10M9 9h6M9 15h6"/>',
 whatsapp:'<path d="M20.5 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20l1.2-4.7A8.5 8.5 0 1 1 20.5 11.5Z"/><path d="M8.2 8.1c.3-.6.6-.6 1-.6h.5l1 2.4-.8 1c.8 1.5 1.8 2.4 3.3 3.1l.9-1 2.3 1.1v.5c0 .4-.2.8-.6 1-1 .5-2.2.4-3.8-.4-2.4-1.2-4-3-4.6-4.8-.5-1.2-.3-1.9.8-2.3Z"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
 contact:'<circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 8h5M16 12h5M17 16h4"/>',
 location:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/>',
 grid:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
 code:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>',
 "check-code":'<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/><path d="m9 19 2 2 5-5"/>',
 shield:'<path d="M12 3 20 6v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.1 0l2-2A5 5 0 0 0 12 3.9l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2A5 5 0 0 0 12 20.1l1.1-1.1"/>',
 brackets:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
 table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16M15 4v16"/>',
 percent:'<path d="m7 17 10-10"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
 trend:'<path d="M4 17 10 11l4 4 6-8"/><path d="M14 7h6v6"/>',
 spark:'<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z"/>',
 "text-lines":'<path d="M4 6h16M4 12h12M4 18h16"/>',
 audio:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
 colors:'<path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.4-3.4 1.5 1.5 0 0 1 1.1-2.6H18a3 3 0 0 0 3-3c0-5-4-9-9-9Z"/><circle cx="7.5" cy="10" r="1"/><circle cx="11" cy="7" r="1"/><circle cx="16" cy="9" r="1"/>',
 dates:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3M8 17h7"/>',
 tools:'<path d="M14 6 18 2l4 4-4 4M3 21l9-9M8 4l4 4-4 4-4-4z"/>'
 };
 return '<svg class="nx-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[key]||paths.tools)+'</svg>';
}

function toolCard(tool,lang){
 const cat=cats.find(c=>c.id===tool.category);
 const seo=SEO_MAP.tools[tool.id]?.[lang];
 const name=seo?.h1||toolName(tool,lang);
 const description=toolDesc(tool,lang);
 const priority=Number(tool.priority)||0;
 const popularTag=({en:"POPULAR",pt:"POPULAR",es:"POPULAR",fr:"POPULAIRE",de:"BELIEBT"})[lang]||"POPULAR";
 const search=[tool.name,tool.name_en,tool.description,tool.description_en,name,description,cat?cat.name:"",cat?catName(cat,lang):"",...Object.values(SEO_MAP.tools[tool.id]||{}).flatMap(item=>[item?.primary,...(item?.secondary||[])])].filter(Boolean).join(" ");
 return '<a class="catalog-tool-row" data-directory-tool data-category="'+tool.category+'" data-search-values="'+esc(search)+'" href="'+prefix(lang)+tool.path+'/"><span class="catalog-tool-icon">'+iconMarkup(tool.category,tool.id)+'</span><span class="catalog-tool-copy"><strong>'+esc(name)+'</strong><small>'+esc(description)+'</small></span>'+(priority?'<span class="catalog-tool-tag">'+popularTag+'</span>':"")+'<span class="catalog-tool-arrow" aria-hidden="true">↗</span></a>';
}
function directory(lang){
 const pt=lang==="pt",locale=lang,route=prefix(lang)+"/tools/";
 const titleByLocale={
  en:tools.length+" Free Online Tools | Nexauren",
  pt:tools.length+" Ferramentas Online Grátis | Nexauren",
  es:tools.length+" herramientas online gratis | Nexauren",
  fr:tools.length+" outils en ligne gratuits | Nexauren",
  de:tools.length+" kostenlose Online-Tools | Nexauren"
 };
 const descByLocale={
  en:"Use "+tools.length+" free browser tools for QR codes, PDF files, images, audio, text, coding and calculations. Search by task or browse a category.",
  pt:"Explora "+tools.length+" ferramentas grátis para QR Code, PDF, imagens, áudio, texto, programação e cálculos. Pesquisa por tarefa ou escolhe uma categoria.",
  es:"Usa "+tools.length+" herramientas gratuitas para QR, PDF, imágenes, audio, texto, programación y cálculos. Busca por tarea o explora las categorías.",
  fr:"Utilisez "+tools.length+" outils gratuits pour PDF, images, QR codes, audio, texte, développement et calculs. Recherchez une tâche ou parcourez les catégories.",
  de:"Nutze "+tools.length+" kostenlose Tools für PDF, Bilder, QR-Codes, Audio, Text, Entwicklung und Berechnungen. Suche nach einer Aufgabe oder Kategorie."
 };
 const labels={
  eyebrow:uiText(lang,"NEXAUREN / TOOL DIRECTORY","NEXAUREN / CATÁLOGO DE FERRAMENTAS"),
  h1:uiText(lang,"Find the right tool.","Encontra a ferramenta certa."),sub:uiText(lang,"Get straight to the task.","Sem perder tempo."),
  intro:uiText(lang,"Search for what you need to do or choose a category. Every tool has its own page and works directly in your browser.","Pesquisa pelo que precisas de fazer ou escolhe uma categoria. Cada ferramenta tem uma página própria e funciona directamente no navegador."),
  placeholder:uiText(lang,"What do you need to do? e.g. compress a PDF, create a QR code…","O que precisas de fazer? Ex.: comprimir PDF, criar QR Code…"),
  all:uiText(lang,"All tools","Todas as ferramentas"),popular:uiText(lang,"POPULAR TOOLS","FERRAMENTAS POPULARES"),
  popularTitle:uiText(lang,"Start with the essentials","Começa pelas ferramentas essenciais"),
  popularDesc:uiText(lang,"Quick access to frequently used tools.","Atalhos para as tarefas mais procuradas."),
  categories:uiText(lang,"BROWSE BY CATEGORY","EXPLORAR POR CATEGORIA"),
  categoriesTitle:uiText(lang,"Choose an area","Escolhe uma área"),
  categoriesDesc:uiText(lang,"Open a category to see only the tools that belong there.","Abre uma categoria para veres apenas as ferramentas dessa área."),
  allTitle:uiText(lang,"All tools","Todas as ferramentas"),
  allDesc:uiText(lang,"Grouped by category so you can find the right tool faster.","Organizadas por categoria para encontrares o que precisas."),
  empty:uiText(lang,"No tools matched your search.","Não encontrámos ferramentas para esta pesquisa."),
  clear:uiText(lang,"Clear search","Limpar pesquisa"),count:uiText(lang,"tools","ferramentas"),
  open:uiText(lang,"Open tool","Abrir ferramenta"),showAll:uiText(lang,"View full category","Ver categoria completa"),
  noInstall:uiText(lang,"No installation","Sem instalação"),browser:uiText(lang,"Browser-based","No navegador"),
  local:uiText(lang,"On-device processing","Processamento no dispositivo"),search:uiText(lang,"Search tools","Pesquisar ferramentas")
 };
 const priorityTools=tools.filter(tool=>Number(tool.priority)>0).sort((a,b)=>Number(a.priority)-Number(b.priority)).slice(0,6);
 const popular=priorityTools.map(tool=>toolCard(tool,lang)).join("");
 const categoryCards=cats.map((cat,index)=>{
  const subset=tools.filter(tool=>tool.category===cat.id);
  return '<a class="catalog-category-card" href="'+prefix(lang)+'/tools/'+cat.id+'/"><span class="catalog-category-icon">'+iconMarkup(cat.id)+'</span><span class="catalog-category-count">'+subset.length+' '+labels.count+'</span><strong>'+esc(catName(cat,lang))+'</strong><small>'+esc(lang==="en"?(cat.description_en||cat.description):localized(cat.description,lang))+'</small><span class="catalog-category-link">'+labels.showAll+' ↗</span></a>';
 }).join("");
 const groups=cats.map(cat=>{
  const subset=tools.filter(tool=>tool.category===cat.id);
  const expanded=false;
  return '<details class="catalog-group" data-directory-group data-category="'+cat.id+'"'+(expanded?" open":"")+'><summary><span class="catalog-group-icon">'+iconMarkup(cat.id)+'</span><span class="catalog-group-heading"><strong>'+esc(catName(cat,lang))+'</strong><small>'+subset.length+' '+labels.count+'</small></span><span class="catalog-group-chevron" aria-hidden="true">⌄</span></summary><div class="catalog-tool-list">'+subset.map(tool=>toolCard(tool,lang)).join("")+'</div></details>';
 }).join("");
 const search='<section class="catalog-search-panel" aria-label="'+labels.search+'"><label class="catalog-search-box"><span class="catalog-search-symbol" aria-hidden="true">⌕</span><input data-directory-search data-count-one="'+({en:"tool",pt:"ferramenta",es:"herramienta",fr:"outil",de:"Tool"}[lang])+'" data-count-many="'+({en:"tools",pt:"ferramentas",es:"herramientas",fr:"outils",de:"Tools"}[lang])+'" type="search" placeholder="'+labels.placeholder+'" aria-label="'+labels.placeholder+'" enterkeyhint="search"><button type="button" data-directory-clear hidden aria-label="'+uiText(lang,"Clear search","Limpar pesquisa")+'">×</button><kbd>/</kbd></label><div class="catalog-search-bottom"><span>'+tools.length+' '+labels.count+'</span><span>✓ '+labels.noInstall+' · ✓ '+labels.browser+'</span></div></section>';
 const hero='<section class="catalog-hero"><div class="catalog-hero-copy"><span class="eyebrow">'+labels.eyebrow+'</span><h1>'+labels.h1+'<br><span>'+labels.sub+'</span></h1><p>'+labels.intro+'</p>'+search+'</div><div class="catalog-hero-art"><div class="catalog-orbit catalog-orbit-one"></div><div class="catalog-orbit catalog-orbit-two"></div><div class="catalog-hero-logo"><img src="/nexauren-symbol.svg" alt="Nexauren"></div><div class="catalog-hero-stat"><strong>'+tools.length+'</strong><span>'+labels.count+'</span></div></div></section>';
 const popularSection='<section class="catalog-section" data-catalog-discovery><div class="catalog-section-heading"><div><span class="eyebrow">'+labels.popular+'</span><h2>'+labels.popularTitle+'</h2><p>'+labels.popularDesc+'</p></div><span class="catalog-heading-index">01 / 03</span></div><div class="catalog-popular-grid">'+popular+'</div></section>';
 const categorySection='<section class="catalog-section" data-catalog-discovery><div class="catalog-section-heading"><div><span class="eyebrow">'+labels.categories+'</span><h2>'+labels.categoriesTitle+'</h2><p>'+labels.categoriesDesc+'</p></div><span class="catalog-heading-index">02 / 03</span></div><div class="catalog-category-grid">'+categoryCards+'</div></section>';
 const listing='<section class="catalog-section catalog-all-section"><div class="catalog-section-heading"><div><span class="eyebrow">03 / '+labels.allTitle.toUpperCase()+'</span><h2>'+labels.allTitle+'</h2><p>'+labels.allDesc+'</p></div><span class="catalog-result-count" data-directory-count>'+tools.length+' '+labels.count+'</span></div><div class="catalog-groups" data-directory-grid>'+groups+'</div><div class="catalog-empty" data-directory-empty hidden><strong>'+labels.empty+'</strong><button type="button" data-directory-reset>'+labels.clear+'</button></div></section>';
 return head(titleByLocale[lang]||titleByLocale.en,descByLocale[lang]||descByLocale.en,SITE+route,lang)+'<body>'+header(lang,"tools")+'<main id="main" class="page-main catalog-page"><nav class="breadcrumbs" aria-label="'+uiText(lang,"Breadcrumb","Caminho de navegação")+'"><a href="'+homePath(lang)+'">'+uiText(lang,"Home","Início")+'</a><span>›</span><span aria-current="page">'+uiText(lang,"Tools","Ferramentas")+'</span></nav>'+hero+popularSection+categorySection+listing+'</main>'+footer(lang);
}
function categoryPage(cat,lang){
 const pt=lang==="pt",locale=lang,seo=SEO_MAP.categories[cat.id]?.[locale];
 const name=catName(cat,lang),desc=lang==="en"?(cat.description_en||english(cat.description)):localized(cat.description,lang),subset=tools.filter(t=>t.category===cat.id),route=(prefix(lang)+"/tools/")+cat.id+"/";
 const h1=seo?.h1||name,intro=seo?.intro||desc;
 const introHeading=uiText(lang,"Tools for specific tasks","Ferramentas para tarefas específicas");
 const related=subset.slice(0,6).map(tool=>'<li><a href="'+prefix(lang)+tool.path+'/">'+esc(toolName(tool,lang))+'</a></li>').join("");
 const dynamicQrLink=cat.id==="qr"?'<p class="category-feature-link"><a href="'+(prefix(lang))+'/tools/dynamic-qr-code-generator-free/">'+uiText(lang,"You can also create dynamic QR codes and edit the destination after printing.","Também podes criar QR Codes dinâmicos e editar o destino depois de imprimir.")+' ↗</a></p>':"";
 const content='<section class="category-seo-content"><div><span class="eyebrow">'+uiText(lang,"FIND THE RIGHT TOOL","ENCONTRA A FERRAMENTA CERTA")+'</span><h2>'+introHeading+'</h2><p>'+esc(intro)+'</p><ul>'+related+'</ul>'+dynamicQrLink+'</div></section>';
 return head(h1+" | Nexauren",seo?.description||desc,SITE+route,lang)+'<body>'+header(lang,"tools")+'<main id="main" class="page-main"><nav class="breadcrumbs"><a href="'+prefix(lang)+'/">'+uiText(lang,"Home","Início")+'</a><span>›</span><a href="'+(prefix(lang)+"/tools/")+'">'+uiText(lang,"Tools","Ferramentas")+'</a><span>›</span><span>'+esc(name)+'</span></nav><section class="page-hero compact"><div><span class="eyebrow">'+uiText(lang,"CATEGORY","CATEGORIA")+' / '+String(cats.indexOf(cat)+1).padStart(2,"0")+'</span><h1>'+esc(h1)+'</h1><p>'+esc(desc)+'</p></div><div class="hero-symbol category-mark">'+iconMarkup(cat.id)+'</div></section>'+content+'<div class="directory-heading"><div><span class="eyebrow">'+uiText(lang,"TOOLS IN THIS CATEGORY","FERRAMENTAS DESTA CATEGORIA")+'</span><h2>'+subset.length+' '+uiText(lang,"available tools","opções disponíveis")+'</h2></div></div><div class="tool-grid">'+subset.map(t=>toolCard(t,lang)).join("")+'</div></main>'+footer(lang);
}
function kindOf(tool){return tool.category||"text";}
function paramHtml(id,lang){
 const pt=lang==="pt";
 const localeText=(en,ptText,es,fr,de)=>({en,pt:ptText,es,fr,de}[lang]||en);
 const today=new Date().toISOString().slice(0,10);
 const yearStart=today.slice(0,4)+"-01-01";
 const field=(key,label,type="text",attrs="",value="")=>'<label class="studio-field"><span>'+esc(label)+'</span><input data-param="'+key+'" type="'+type+'" '+attrs+(value!==""?' value="'+esc(value)+'"':"")+'></label>';
 const select=(key,label,options,selected)=>'<label class="studio-field"><span>'+esc(label)+'</span><select data-param="'+key+'">'+options.map(([value,text])=>'<option value="'+esc(value)+'"'+(value===selected?' selected':"")+'>'+esc(text)+'</option>').join("")+'</select></label>';
 const check=(key,label,checked=true)=>'<label class="studio-check"><input data-param="'+key+'" type="checkbox"'+(checked?" checked":"")+'><span>'+esc(label)+'</span></label>';
 const quality=(key="a",value="78")=>field(key,pt?"Qualidade":"Quality","number",'min="35" max="95" step="1"',value);
 let out='<div class="studio-options">';
 if(id==="favicon-generator"){
  out+=field("a",localeText("Letters (1–3)","Letras (1–3)","Letras (1–3)","Initiales (1–3)","Buchstaben (1–3)"),"text",'maxlength="3" placeholder="NX"',"N");
  out+=select("b",localeText("Symbol","Símbolo","Símbolo","Symbole","Symbol"),[["initials",localeText("Initials","Letras","Iniciales","Initiales","Initialen")],["spark",localeText("Spark","Brilho","Destello","Éclat","Funkeln")],["star",localeText("Star","Estrela","Estrella","Étoile","Stern")],["bolt",localeText("Bolt","Raio","Rayo","Éclair","Blitz")],["globe",localeText("Globe","Globo","Globo","Globe","Globus")],["heart",localeText("Heart","Coração","Corazón","Cœur","Herz")],["diamond",localeText("Diamond","Diamante","Diamante","Diamant","Diamant")],["shield",localeText("Shield","Escudo","Escudo","Bouclier","Schild")]],"initials");
  out+=field("c",localeText("Main colour","Cor principal","Color principal","Couleur principale","Hauptfarbe"),"color","","#087F52");
  out+=field("d",localeText("Symbol colour","Cor do símbolo","Color del símbolo","Couleur du symbole","Symbolfarbe"),"color","","#FFFFFF");
  out+=select("e",localeText("Shape","Forma","Forma","Forme","Form"),[["rounded",localeText("Rounded square","Quadrado arredondado","Cuadrado redondeado","Carré arrondi","Abgerundetes Quadrat")],["circle",localeText("Circle","Círculo","Círculo","Cercle","Kreis")],["square",localeText("Square","Quadrado","Cuadrado","Carré","Quadrat")]],"rounded");
  out+=select("f",localeText("Fill style","Preenchimento","Relleno","Remplissage","Füllstil"),[["gradient",localeText("Gradient","Gradiente","Degradado","Dégradé","Verlauf")],["solid",localeText("Solid colour","Cor sólida","Color sólido","Couleur unie","Einfarbig")]],"gradient");
  out+=field("g",localeText("Accent colour","Segunda cor","Color de acento","Couleur d’accent","Akzentfarbe"),"color","","#25C787");
  out+='<div class="favicon-live-preview"><canvas data-favicon-canvas width="160" height="160" aria-label="'+localeText("Favicon preview","Pré-visualização do favicon","Vista previa del favicon","Aperçu du favicon","Favicon-Vorschau")+'"></canvas><div><b>'+localeText("Live preview","Pré-visualização ao vivo","Vista previa en directo","Aperçu en direct","Live-Vorschau")+'</b><small>'+localeText("Changes appear as you edit.","As alterações aparecem imediatamente.","Los cambios aparecen al editar.","Les modifications apparaissent immédiatement.","Änderungen werden sofort angezeigt.")+'</small></div></div>';
 }else if(id==="image-compressor"){
  out+=quality("a","78");
  out+=field("b",pt?"Largura máxima (px)":"Maximum width (px)","number",'min="1" max="12000" step="1"',"1920");
  out+=field("c",pt?"Altura máxima (px)":"Maximum height (px)","number",'min="1" max="12000" step="1"',"1920");
  out+=select("d",pt?"Formato de saída":"Output format",[["image/webp","WebP"],["image/jpeg","JPG"],["image/png","PNG (sem perdas / lossless)"]],"image/webp");
 }else if(id==="image-resizer"){
  out+=field("a",pt?"Largura máxima (px)":"Maximum width (px)","number",'min="1" max="12000" step="1"',"1280");
  out+=field("b",pt?"Altura máxima (px)":"Maximum height (px)","number",'min="1" max="12000" step="1"',"1280");
  out+=select("c",pt?"Método de redimensionamento":"Resampling method",[["lanczos3","Lanczos 3"],["mitchell","Mitchell"],["catrom","Catmull–Rom"]],"lanczos3");
  out+=select("d",pt?"Formato de saída":"Output format",[["image/webp","WebP"],["image/jpeg","JPG"],["image/png","PNG"]],"image/webp");
  out+=quality("e","80");
 }else if(id==="image-cropper"){
  out+=select("a",pt?"Proporção de recorte":"Crop ratio",[["1:1","1:1 · Quadrado / Square"],["4:5","4:5 · Retrato / Portrait"],["3:2","3:2"],["16:9","16:9 · Paisagem / Landscape"],["free",pt?"Centro (3:2)":"Center crop (3:2)"]],"1:1");
  out+=select("b",pt?"Formato de saída":"Output format",[["image/webp","WebP"],["image/jpeg","JPG"],["image/png","PNG"]],"image/webp");
  out+=quality("c","82");
 }else if(id==="image-converter"){
  out+=select("a",pt?"Converter para":"Convert to",[["image/webp","WebP"],["image/jpeg","JPG"],["image/png","PNG"]],"image/webp");
  out+=quality("b","82");
 }else if(id==="image-watermark"){
  out+=field("a",pt?"Texto da marca de água":"Watermark text","text",'maxlength="100"',"NEXAUREN");
  out+=select("b",pt?"Posição":"Position",[["bottom-right",pt?"Inferior direita":"Bottom right"],["bottom-left",pt?"Inferior esquerda":"Bottom left"],["top-right",pt?"Superior direita":"Top right"],["top-left",pt?"Superior esquerda":"Top left"],["center",pt?"Centro":"Center"]],"bottom-right");
  out+=field("c",pt?"Cor":"Colour","color",'',"#FFFFFF");
  out+=field("d",pt?"Opacidade (%)":"Opacity (%)","number",'min="10" max="100" step="1"',"78");
  out+=field("e",pt?"Tamanho (%)":"Size (%)","number",'min="2" max="18" step="1"',"6");
  out+=select("f",pt?"Formato de saída":"Output format",[["image/webp","WebP"],["image/jpeg","JPG"],["image/png","PNG"]],"image/webp");
 }else if(id==="pdf-compressor"){
  out+=field("a",pt?"Qualidade JPEG (%)":"JPEG quality (%)","number",'min="35" max="85" step="1"',"58");
  out+=select("b",pt?"Resolução das páginas":"Page resolution",[["0.9","Baixa · 65 DPI"],["1","Equilibrada · 72 DPI"],["1.25","Alta · 90 DPI"],["1.5","Muito alta · 108 DPI"]],"1");
 }else if(id==="pdf-splitter"){
  out+=field("a",pt?"Páginas (ex.: 1-3, 5, 8-10)":"Pages (e.g. 1-3, 5, 8-10)","text",'placeholder="1-3,5"',"");
 }else if(id==="pdf-to-jpg"){
  out+=field("a",pt?"Qualidade JPG (%)":"JPG quality (%)","number",'min="45" max="95" step="1"',"82");
  out+=select("b",pt?"Resolução":"Resolution",[["1","Normal · 72 DPI"],["1.5","Alta · 108 DPI"],["2","Muito alta · 144 DPI"]],"1.5");
 }else if(id==="jpg-to-pdf"){
  out+=select("a",pt?"Tamanho da página":"Page size",[["fit","Ajustar à imagem / Fit to image"],["a4","A4"],["letter","Letter"]],"fit");
  out+=select("b",pt?"Margem":"Margin",[["0","Sem margem / None"],["24","Pequena / Small"],["48","Grande / Large"]],"24");
 }else if(id==="qr-code-generator"){
  out+=select("a",pt?"Tipo de conteúdo":"Content type",[["url","Website URL"],["text",pt?"Texto":"Text"],["email","Email"],["phone",pt?"Telefone":"Phone"]],"url");
  out+=field("b",pt?"Tamanho (px)":"Size (px)","number",'min="256" max="1200" step="64"',"640");
  out+=select("c",pt?"Correcção de erros":"Error correction",[["L","Low · L"],["M","Medium · M"],["Q","High · Q"],["H","Highest · H"]],"H");
  out+=field("d",pt?"Cor dos módulos":"Module colour","color","", "#174D3A");
  out+=field("e",pt?"Cor de fundo":"Background colour","color","", "#FFFFFF");
 }else if(id==="wifi-qr-code-generator"){
  out+=field("a",pt?"Nome da rede (SSID)":"Network name (SSID)","text",'maxlength="120" required',"");
  out+=field("b",pt?"Palavra-passe":"Password","text",'maxlength="120"',"");
  out+=select("c",pt?"Segurança":"Security",[["WPA","WPA / WPA2 / WPA3"],["WEP","WEP"],["nopass",pt?"Rede aberta":"Open network"]],"WPA");
  out+=check("d",pt?"Rede oculta":"Hidden network",false);
 }else if(id==="text-case-converter"){
  out+=select("a",pt?"Formato de saída":"Output case",[["upper","MAIÚSCULAS / UPPERCASE"],["lower","minúsculas / lowercase"],["title","Formato de título / Title Case"],["sentence","Frase / Sentence case"],["camel","camelCase"],["pascal","PascalCase"],["snake","snake_case"],["kebab","kebab-case"],["constant","CONSTANT_CASE"]],"upper");
 }else if(id==="text-find-replace"){
  out+=field("a",pt?"Texto a localizar":"Find text","text",'maxlength="500"',"");
  out+=field("b",pt?"Substituir por":"Replace with","text",'maxlength="500"',"");
  out+=select("c",pt?"Correspondência":"Matching",[["insensitive",pt?"Ignorar maiúsculas":"Ignore case"],["sensitive",pt?"Distinguir maiúsculas":"Match case"]],"insensitive");
  out+=check("d",pt?"Apenas palavras completas":"Whole words only",false);
 }else if(id==="json-formatter"){
  out+=select("a",pt?"Formato de saída":"Output format",[["pretty",pt?"Formatado":"Beautified"],["minified",pt?"Compacto":"Minified"]],"pretty");
  out+=select("b",pt?"Indentação":"Indentation",[["2","2 espaços / spaces"],["4","4 espaços / spaces"],["tab","Tab"]],"2");
 }else if(id==="base64-toolkit"){
  out+=select("a",pt?"Acção":"Action",[["encode",pt?"Codificar texto para Base64":"Encode text to Base64"],["decode",pt?"Descodificar Base64 para texto":"Decode Base64 to text"]],"encode");
 }else if(id==="password-generator"){
  out+=field("a",pt?"Comprimento":"Length","number",'min="8" max="128" step="1"',"20");
  out+='<div class="studio-check-grid">'+check("b",pt?"Letras maiúsculas":"Uppercase letters",true)+check("c",pt?"Letras minúsculas":"Lowercase letters",true)+check("d",pt?"Números":"Numbers",true)+check("e",pt?"Símbolos":"Symbols",true)+'</div>';
 }else if(id==="unit-converter"){
  out+=field("a",pt?"Valor":"Value","number",'step="any" required',"1");
  out+=select("b",pt?"Conversão":"Conversion",[
   ["km-mi","Kilómetros → Miles / Kilometres → Miles"],["mi-km","Miles → Kilómetros / Miles → Kilometres"],
   ["m-ft","Metros → Pés / Metres → Feet"],["ft-m","Pés → Metros / Feet → Metres"],
   ["kg-lb","Quilogramas → Libras / Kilograms → Pounds"],["lb-kg","Libras → Quilogramas / Pounds → Kilograms"],
   ["c-f","Celsius → Fahrenheit"],["f-c","Fahrenheit → Celsius"],["c-k","Celsius → Kelvin"],
   ["l-gal","Litros → US gallons"],["ml-oz","Mililitros → US fluid ounces"],["mb-mib","MB → MiB"],["gb-gib","GB → GiB"]
  ],"km-mi");
 }else if(id==="qr-whatsapp-generator"){
  out+=field("a",pt?"Número com indicativo do país":"Phone number with country code","tel",'maxlength="20" placeholder="+258..." required',"");
  out+=field("b",pt?"Mensagem inicial (opcional)":"Pre-filled message (optional)","text",'maxlength="300"',"");
 }else if(id==="qr-email-generator"){
  out+=field("a","Email","email",'maxlength="180" required',"");
  out+=field("b",pt?"Assunto":"Subject","text",'maxlength="120"',"");
  out+=field("c",pt?"Mensagem":"Message","text",'maxlength="300"',"");
 }else if(id==="qr-vcard-generator"){
  out+=field("a",pt?"Nome completo":"Full name","text",'maxlength="120" required',"");
  out+=field("b",pt?"Telefone":"Phone","tel",'maxlength="40"',"");
  out+=field("c","Email","email",'maxlength="180"',"");
  out+=field("d",pt?"Empresa":"Company","text",'maxlength="120"',"");
 }else if(id==="qr-location-generator"){
  out+=field("a","Latitude","number",'min="-90" max="90" step="any" required',"");
  out+=field("b","Longitude","number",'min="-180" max="180" step="any" required',"");
  out+=field("c",pt?"Nome do local (opcional)":"Location label (optional)","text",'maxlength="100"',"");
 }else if(id==="bulk-qr-code-generator"){
  out+=field("a",pt?"Tamanho de cada QR (px)":"QR size (px)","number",'min="256" max="1000" step="32"',"480");
 }else if(id==="regex-tester"){
  out+=field("a",pt?"Expressão regular":"Regular expression","text",'maxlength="300" placeholder="\\b[a-z]+\\b" required',"");
  out+=select("b","Flags",[["g","g · Global"],["gi","gi · Global + ignore case"],["m","m · Multiline"],["gm","gm · Global + multiline"],["i","i · Ignore case"]],"gi");
 }else if(id==="timestamp-converter"){
  out+=select("a",pt?"Unidade do timestamp":"Timestamp unit",[["s",pt?"Segundos":"Seconds"],["ms","Milliseconds"]],"s");
 }else if(id==="html-escape"){
  out+=select("a",pt?"Operação":"Operation",[["encode",pt?"Escapar HTML":"Escape HTML"],["decode",pt?"Descodificar entidades":"Decode entities"]],"encode");
 }else if(id==="csv-validator"){
  out+=select("a",pt?"Separador de colunas":"Column delimiter",[[",",pt?"Vírgula (,)":"Comma (,)"],["semicolon",pt?"Ponto e vírgula (;)":"Semicolon (;)"],["tab","Tab"]],",");
 }else if(id==="text-sort-lines"){
  out+=select("a",pt?"Ordem":"Order",[["asc",pt?"A a Z":"A to Z"],["desc",pt?"Z a A":"Z to A"]],"asc");
 }else if(id==="uuid-generator"){
  out+=field("a",pt?"Quantidade de UUIDs":"Number of UUIDs","number",'min="1" max="50" step="1" required',"1");
 }else if(id==="lorem-generator"){
  out+=field("a",pt?"Número de parágrafos":"Number of paragraphs","number",'min="1" max="10"',"2");
  out+=field("b",pt?"Palavras por parágrafo":"Words per paragraph","number",'min="20" max="250"',"60");
 }else if(id==="percentage-calculator"){
  out+=field("a",pt?"Valor":"Amount","number",'step="any" required',"100");
  out+=field("b",pt?"Percentagem (%)":"Percentage (%)","number",'step="any" required',"15");
 }else if(id==="percentage-change"){
  out+=field("a",pt?"Valor inicial":"Original value","number",'step="any" required',"100");
  out+=field("b",pt?"Valor final":"New value","number",'step="any" required',"120");
 }else if(id==="image-rotate"){
  out+=select("a",pt?"Ângulo":"Rotation angle",[["90","90°"],["180","180°"],["270","270°"]],"90");
 }else if(id==="image-flip"){
  out+=select("a",pt?"Direcção":"Direction",[["horizontal",pt?"Horizontal":"Horizontal"],["vertical",pt?"Vertical":"Vertical"]],"horizontal");
 }else if(id==="pdf-rotate"){
  out+=select("a",pt?"Ângulo de rotação":"Rotation angle",[["90","90°"],["180","180°"],["270","270°"]],"90");
 }else if(id==="pdf-remove-pages"){
  out+=field("a",pt?"Páginas a remover (ex.: 2, 4-6)":"Pages to remove (e.g. 2, 4-6)","text",'placeholder="2,4-6" required',"");
 }else if(id==="pdf-reorder-pages"){
  out+=field("a",pt?"Nova sequência completa (ex.: 3, 1, 2)":"New complete order (e.g. 3, 1, 2)","text",'placeholder="3,1,2" required',"");
 }else if(id==="pdf-duplicate-page"){
  out+=field("a",pt?"Número da página":"Page number","number",'min="1" step="1" required',"1");
  out+=field("b",pt?"Número de cópias":"Number of copies","number",'min="1" max="10" step="1"',"1");
 }else if(id==="audio-cutter"){
  out+=field("a",pt?"Início (segundos)":"Start (seconds)","number",'min="0" step="0.1"',"0");
  out+=field("b",pt?"Fim (segundos)":"End (seconds)","number",'min="0" step="0.1"',"30");
 }else if(id==="audio-normalizer"){
  out+=field("a",pt?"Pico pretendido (dB)":"Target peak (dB)","number",'min="-12" max="0" step="0.5"',"-1");
 }else if(id==="audio-trim-silence"){
  out+=field("a",pt?"Limiar de silêncio (dB)":"Silence threshold (dB)","number",'min="-80" max="-10" step="1"',"-45");
 }else if(id==="audio-volume"){
  out+=field("a",pt?"Ganho (dB)":"Gain (dB)","number",'min="-24" max="24" step="1"',"0");
 }else if(id==="audio-fade-in"||id==="audio-fade-out"){
  out+=field("a",pt?"Duração do efeito (segundos)":"Effect duration (seconds)","number",'min="0.1" max="60" step="0.1"',"2");
 }else if(id==="audio-speed"){
  out+=field("a",pt?"Velocidade (0,5 a 2)":"Speed (0.5 to 2)","number",'min="0.5" max="2" step="0.1"',"1.2");
 }else if(id==="csv-to-json"){
  out+=select("a",pt?"Separador":"Delimiter",[[",","Vírgula / Comma"],["semicolon","Ponto e vírgula / Semicolon"],["tab","Tab"]],",");
  out+=check("b",pt?"Primeira linha contém cabeçalhos":"First row contains headers",true);
 }else if(id==="json-to-csv"){
  out+=select("a",pt?"Separador":"Delimiter",[[",","Vírgula / Comma"],["semicolon","Ponto e vírgula / Semicolon"],["tab","Tab"]],",");
 }else if(id==="random-number-generator"){
  out+=field("a",pt?"Valor mínimo":"Minimum","number",'step="1"',"1");
  out+=field("b",pt?"Valor máximo":"Maximum","number",'step="1"',"100");
  out+=field("c",pt?"Quantidade":"Quantity","number",'min="1" max="100" step="1"',"1");
 }else if(id==="username-generator"){
  out+=field("a",pt?"Palavra base (opcional)":"Base word (optional)","text",'maxlength="18"',"");
  out+=field("b",pt?"Quantidade":"Quantity","number",'min="1" max="30" step="1"',"8");
 }else if(id==="hex-generator"){
  out+=field("a",pt?"Comprimento (caracteres)":"Length (characters)","number",'min="2" max="128" step="1"',"12");
 }else if(id==="css-gradient-generator"){
  out+=field("a",pt?"Primeira cor":"First colour","color","","#1D4ED8");
  out+=field("b",pt?"Segunda cor":"Second colour","color","","#9333EA");
  out+=field("c",pt?"Ângulo (graus)":"Angle (degrees)","number",'min="0" max="360"',"135");
 }else if(id==="html-starter-generator"){
  out+=field("a",pt?"Título da página":"Page title","text",'maxlength="120"',"My page");
  out+=field("b","HTML lang","text",'maxlength="12"',"en");
  out+=field("c",pt?"Descrição":"Description","text",'maxlength="160"',"A simple web page.");
 }else if(id==="discount-calculator"||id==="vat-calculator"){
  out+=field("a",pt?"Valor":"Amount","number",'min="0" step="any"',"100");
  out+=field("b",pt?(id==="vat-calculator"?"Taxa de IVA (%)":"Desconto (%)"):(id==="vat-calculator"?"VAT rate (%)":"Discount (%)"),"number",'min="0" max="100" step="any',"16");
 }else if(id==="rule-of-three"){
  out+=field("a","A","number",'step="any"',"2");
  out+=field("b","B","number",'step="any"',"4");
  out+=field("c","C","number",'step="any"',"6");
 }else if(id==="simple-interest"||id==="compound-interest"){
  out+=field("a",pt?"Capital inicial":"Principal","number",'min="0" step="any"',"1000");
  out+=field("b",pt?"Taxa anual (%)":"Annual rate (%)","number",'min="0" step="any"',"5");
  out+=field("c",pt?"Período (anos)":"Period (years)","number",'min="0" step="any"',"3");
  if(id==="compound-interest")out+=field("d",pt?"Capitalizações por ano":"Compounding periods per year","number",'min="1" max="365" step="1"',"12");
 }else if(id==="bill-splitter"){
  out+=field("a",pt?"Total da conta":"Bill total","number",'min="0" step="any"',"100");
  out+=field("b",pt?"Número de pessoas":"Number of people","number",'min="1" max="1000" step="1',"2");
  out+=field("c",pt?"Gorjeta (%)":"Tip (%)","number",'min="0" max="100" step="any"',"0");
 }else if(id==="hex-to-rgb"||id==="complementary-color"||id==="analogous-palette"||id==="text-color-picker"){
  out+=field("a",pt?"Cor HEX":"HEX colour","text",'pattern="#?[0-9A-Fa-f]{3}([0-9A-Fa-f]{3})?"',"#2563EB");
 }else if(id==="rgb-to-hex"){
  out+=field("a","Red","number",'min="0" max="255" step="1"',"37");
  out+=field("b","Green","number",'min="0" max="255" step="1"',"99");
  out+=field("c","Blue","number",'min="0" max="255" step="1"',"235");
 }else if(id==="contrast-checker"){
  out+=field("a",pt?"Cor do texto":"Text colour","text",'',"#111111");
  out+=field("b",pt?"Cor de fundo":"Background colour","text",'',"#FFFFFF");
 }else if(id==="gradient-css"){
  out+=field("a",pt?"Primeira cor":"First colour","text",'',"#2563EB");
  out+=field("b",pt?"Segunda cor":"Second colour","text",'',"#7C3AED");
  out+=select("c",pt?"Tipo de gradiente":"Gradient type",[["linear","Linear"],["radial","Radial"]],"linear");
  out+=select("d",pt?"Direcção":"Direction",[["to right","To right"],["to left","To left"],["to bottom","To bottom"],["to top","To top"],["to bottom right","To bottom right"]],"to right");
 }else if(id==="color-mixer"){
  out+=field("a",pt?"Primeira cor HEX":"First HEX colour","text",'',"#FF0000");
  out+=field("b",pt?"Segunda cor HEX":"Second HEX colour","text",'',"#0000FF");
 }else if(id==="alpha-color"){
  out+=field("a",pt?"Cor HEX":"HEX colour","text",'',"#2563EB");
  out+=field("b",pt?"Opacidade (%)":"Opacity (%)","number",'min="0" max="100" step="1"',"50");
 }else if(id==="date-difference"){
  out+=field("a",pt?"Data inicial":"Start date","date",'required',yearStart);
  out+=field("b",pt?"Data final":"End date","date",'required',today);
 }else if(id==="date-add-days"||id==="date-subtract-days"){
  out+=field("a",pt?"Data":"Date","date",'required',today);
  out+=field("b",pt?"Número de dias":"Number of days","number",'step="1"',"30");
 }else if(id==="date-to-iso"||id==="weekday-finder"||id==="iso-week"){
  out+=field("a",pt?"Data":"Date","date",'required',today);
 }else if(id==="age-calculator"){
  out+=field("a",pt?"Data de nascimento":"Date of birth","date",'required',"2000-01-01");
  out+=field("b",pt?"Data de referência (opcional)":"Reference date (optional)","date","","");
 }else if(id==="days-in-month"){
  out+=field("a",pt?"Ano":"Year","number",'min="1" max="9999" step="1"',"2026");
  out+=field("b",pt?"Mês (1–12)":"Month (1–12)","number",'min="1" max="12" step="1"',"2");
 }else if(id==="time-converter"){
  out+=field("a",pt?"Hora (ex.: 14:30 ou 2:30 PM)":"Time (e.g. 14:30 or 2:30 PM)","text",'placeholder="14:30 or 2:30 PM"',"14:30");
 }
 return out+'</div>';
}
function toolPage(tool,lang){
 const pt=lang==="pt",locale=lang,kind=kindOf(tool),id=tool.id,name=toolName(tool,lang),desc=toolDesc(tool,lang),seo=SEO_MAP.tools[id]?.[locale],category=cats.find(item=>item.id===tool.category),categoryName=category?catName(category,lang):uiText(lang,"Tools","Ferramentas");
 const route=(prefix(lang))+tool.path+"/",canonical=SITE+route;
 const fileTool=(["image","pdf","audio"].includes(kind)&&id!=="favicon-generator")||id==="qr-code-scanner";
 const multi=["pdf-merger","jpg-to-pdf"].includes(id);
 const fileAccept=kind==="audio"?"audio/*":kind==="image"?"image/*,.heic,.heif,.avif,.bmp,.gif":id==="qr-code-scanner"?"image/*":id==="jpg-to-pdf"?"image/jpeg,image/png,image/webp":".pdf,application/pdf";
 const runLabel=pt?({
  "qr-code-generator":"Gerar QR Code","qr-code-scanner":"Ler QR Code","wifi-qr-code-generator":"Gerar QR Code Wi-Fi",
  "qr-whatsapp-generator":"Criar QR Code WhatsApp","qr-email-generator":"Criar QR Code de e-mail","qr-vcard-generator":"Criar QR Code de contacto",
  "qr-location-generator":"Criar QR Code de localização","bulk-qr-code-generator":"Gerar QR Codes em lote",
  "json-formatter":"Formatar JSON","json-minifier":"Minificar JSON","json-validator":"Validar JSON","jwt-decoder":"Descodificar JWT",
  "regex-tester":"Testar expressão","timestamp-converter":"Converter timestamp","url-parser":"Analisar URL","html-escape":"Converter entidades HTML",
  "css-minifier":"Minificar CSS","csv-validator":"Validar CSV","uuid-generator":"Gerar UUID","lorem-generator":"Gerar texto",
  "percentage-calculator":"Calcular percentagem","percentage-change":"Calcular variação percentual",
  "pdf-page-counter":"Contar páginas","pdf-metadata":"Consultar metadados","image-info":"Ver informações da imagem",
  "image-rotate":"Rodar imagem","image-flip":"Espelhar imagem","image-grayscale":"Converter para preto e branco","image-invert":"Inverter cores","image-base64":"Converter imagem para Base64","favicon-generator":"Criar pacote de favicon",
  "pdf-rotate":"Rodar páginas PDF","pdf-remove-pages":"Remover páginas PDF","pdf-reorder-pages":"Reordenar páginas PDF","pdf-duplicate-page":"Duplicar página PDF","pdf-clean-metadata":"Limpar metadados PDF",
  "audio-cutter":"Cortar áudio","audio-normalizer":"Normalizar volume","audio-trim-silence":"Remover silêncio","audio-volume":"Ajustar volume","audio-fade-in":"Aplicar Fade In","audio-fade-out":"Aplicar Fade Out","audio-reverse":"Inverter áudio","audio-speed":"Alterar velocidade","audio-mono":"Converter para mono","audio-info":"Ver informações do áudio",
  "text-reverse-lines":"Inverter linhas","text-slug":"Criar URL amigável","csv-to-json":"Converter CSV para JSON","json-to-csv":"Converter JSON para CSV","sha256-generator":"Gerar hash SHA-256",
  "random-number-generator":"Gerar números","username-generator":"Gerar nomes de utilizador","hex-generator":"Gerar valores HEX","css-gradient-generator":"Gerar gradiente CSS","html-starter-generator":"Gerar HTML inicial","json-schema-generator":"Gerar JSON Schema",
  "discount-calculator":"Calcular desconto","vat-calculator":"Calcular IVA","rule-of-three":"Resolver regra de três","average-calculator":"Calcular média","simple-interest":"Calcular juros simples","compound-interest":"Calcular juros compostos","bill-splitter":"Dividir conta",
  "hex-to-rgb":"Converter HEX para RGB","rgb-to-hex":"Converter RGB para HEX","contrast-checker":"Verificar contraste","complementary-color":"Gerar cor complementar","analogous-palette":"Criar paleta análoga","gradient-css":"Gerar gradiente CSS","color-mixer":"Misturar cores","random-color":"Gerar cor aleatória","alpha-color":"Converter cor com transparência","text-color-picker":"Escolher cor de texto",
  "date-difference":"Calcular diferença entre datas","date-add-days":"Adicionar dias","date-subtract-days":"Subtrair dias","date-to-iso":"Converter data para ISO","unix-time":"Gerar Unix timestamp","age-calculator":"Calcular idade","weekday-finder":"Descobrir dia da semana","days-in-month":"Contar dias do mês","iso-week":"Calcular semana ISO","time-converter":"Converter formato de hora"
 }[id]||(["pdf","image","audio"].includes(kind)?"Processar ficheiro":"Executar ferramenta")):({
  "qr-code-generator":"Generate QR code","qr-code-scanner":"Scan QR code","wifi-qr-code-generator":"Generate Wi-Fi QR code",
  "qr-whatsapp-generator":"Create WhatsApp QR code","qr-email-generator":"Create email QR code","qr-vcard-generator":"Create contact QR code",
  "qr-location-generator":"Create location QR code","bulk-qr-code-generator":"Generate QR codes in bulk",
  "json-formatter":"Format JSON","json-minifier":"Minify JSON","json-validator":"Validate JSON","jwt-decoder":"Decode JWT",
  "regex-tester":"Test expression","timestamp-converter":"Convert timestamp","url-parser":"Parse URL","html-escape":"Convert HTML entities",
  "css-minifier":"Minify CSS","csv-validator":"Validate CSV","uuid-generator":"Generate UUID","lorem-generator":"Generate text",
  "percentage-calculator":"Calculate percentage","percentage-change":"Calculate percentage change",
  "pdf-page-counter":"Count PDF pages","pdf-metadata":"View PDF metadata","image-info":"View image details",
  "image-rotate":"Rotate image","image-flip":"Flip image","image-grayscale":"Convert to grayscale","image-invert":"Invert image colours","image-base64":"Convert image to Base64","favicon-generator":"Build favicon package",
  "pdf-rotate":"Rotate PDF pages","pdf-remove-pages":"Remove PDF pages","pdf-reorder-pages":"Reorder PDF pages","pdf-duplicate-page":"Duplicate PDF page","pdf-clean-metadata":"Clear PDF metadata",
  "audio-cutter":"Cut audio","audio-normalizer":"Normalize audio","audio-trim-silence":"Trim silence","audio-volume":"Change audio volume","audio-fade-in":"Apply fade-in","audio-fade-out":"Apply fade-out","audio-reverse":"Reverse audio","audio-speed":"Change audio speed","audio-mono":"Convert to mono","audio-info":"View audio information",
  "text-reverse-lines":"Reverse text lines","text-slug":"Generate URL slug","csv-to-json":"Convert CSV to JSON","json-to-csv":"Convert JSON to CSV","sha256-generator":"Generate SHA-256 hash",
  "random-number-generator":"Generate random numbers","username-generator":"Generate usernames","hex-generator":"Generate HEX values","css-gradient-generator":"Generate CSS gradient","html-starter-generator":"Generate HTML starter","json-schema-generator":"Generate JSON Schema",
  "discount-calculator":"Calculate discount","vat-calculator":"Calculate VAT","rule-of-three":"Solve proportion","average-calculator":"Calculate average","simple-interest":"Calculate simple interest","compound-interest":"Calculate compound interest","bill-splitter":"Split a bill",
  "hex-to-rgb":"Convert HEX to RGB","rgb-to-hex":"Convert RGB to HEX","contrast-checker":"Check colour contrast","complementary-color":"Generate complementary colour","analogous-palette":"Create analogous palette","gradient-css":"Generate CSS gradient","color-mixer":"Mix colours","random-color":"Generate random colour","alpha-color":"Convert HEX with alpha","text-color-picker":"Choose accessible text colour",
  "date-difference":"Calculate date difference","date-add-days":"Add days to date","date-subtract-days":"Subtract days from date","date-to-iso":"Convert date to ISO","unix-time":"Generate Unix timestamp","age-calculator":"Calculate age","weekday-finder":"Find weekday","days-in-month":"Count days in month","iso-week":"Calculate ISO week","time-converter":"Convert time format"
 }[id]||(["pdf","image","audio"].includes(kind)?"Process file":"Run tool"));
 const displayRunLabel=lang==="pt"?runLabel:uiText(lang,"Run tool","Executar ferramenta");
 const labels={
  home:uiText(lang,"Home","Início"),
  tools:uiText(lang,"Tools","Ferramentas"),
  workspace:uiText(lang,"Step 1 · Add your input","Passo 1 · Adiciona os dados"),
  input:uiText(lang,"Input text or data","Texto ou dados de entrada"),
  drop:uiText(lang,"Choose or drop files","Escolher ou arrastar ficheiros"),
  run:displayRunLabel,
  result:uiText(lang,"Your result","Resultado"),
  copy:uiText(lang,"Copy result","Copiar resultado"),
  reset:uiText(lang,"Clear","Limpar"),
  download:uiText(lang,"Download","Descarregar"),
  ready:uiText(lang,"Ready","Pronto"),
  local:uiText(lang,"On-device processing","Processamento no dispositivo"),
  help:uiText(lang,"Files are processed locally in your browser.","Os ficheiros são processados localmente no teu navegador."),
  empty:uiText(lang,"Your result will appear here after processing.","O resultado aparecerá aqui depois do processamento.")
 };
 const input=fileTool
  ?'<label class="studio-dropzone"><input data-file type="file" accept="'+fileAccept+'" '+(multi?"multiple":"")+'><span class="drop-icon">'+iconMarkup(kind,id)+'</span><b data-file-name>'+labels.drop+'</b><small>'+(multi?uiText(lang,"You can select multiple files.","Podes seleccionar vários ficheiros."):kind==="image"?uiText(lang,"JPG, PNG, WebP, AVIF, HEIC/HEIF, GIF and BMP. Files stay on your device.","JPG, PNG, WebP, AVIF, HEIC/HEIF, GIF e BMP. Os ficheiros permanecem no teu dispositivo."):labels.help)+'</small><span class="drop-action">'+uiText(lang,"Choose file","Escolher ficheiro")+'</span></label>'
  :(["favicon-generator","password-generator","unit-converter","wifi-qr-code-generator","qr-whatsapp-generator","qr-email-generator","qr-vcard-generator","qr-location-generator","uuid-generator","lorem-generator","percentage-calculator","percentage-change","image-rotate","image-flip","image-grayscale","image-invert","image-base64","pdf-rotate","pdf-remove-pages","pdf-reorder-pages","pdf-duplicate-page","pdf-clean-metadata","audio-normalizer","audio-trim-silence","audio-volume","audio-fade-in","audio-fade-out","audio-speed","audio-reverse","audio-mono","audio-info","random-number-generator","username-generator","hex-generator","css-gradient-generator","html-starter-generator","discount-calculator","vat-calculator","rule-of-three","simple-interest","compound-interest","bill-splitter","hex-to-rgb","rgb-to-hex","contrast-checker","complementary-color","analogous-palette","gradient-css","color-mixer","random-color","alpha-color","text-color-picker","date-difference","date-add-days","date-subtract-days","date-to-iso","unix-time","age-calculator","weekday-finder","days-in-month","iso-week","time-converter"].includes(id)?"":'<label class="studio-field studio-text-input"><span>'+labels.input+'</span><textarea data-main-input rows="8" spellcheck="false" placeholder="'+uiText(lang,"Type or paste your content here…","Escreve ou cola o conteúdo aqui…")+'"></textarea></label>');
 const camera=id==="qr-code-scanner"?'<button type="button" class="studio-secondary" data-camera-start>'+iconMarkup("scan")+' '+uiText(lang,"Open camera","Abrir câmara")+'</button><div class="camera-stage" data-camera-stage hidden></div>':"";
 const help=id==="favicon-generator"?({en:"Customize the icon and download a ZIP package with common website formats and sizes.",pt:"Personaliza o ícone e descarrega um pacote ZIP com formatos e tamanhos comuns para websites.",es:"Personaliza el icono y descarga un paquete ZIP con formatos y tamaños habituales para sitios web.",fr:"Personnalisez l’icône et téléchargez un pack ZIP avec les formats et tailles courants pour les sites web.",de:"Passe das Symbol an und lade ein ZIP-Paket mit gängigen Website-Formaten und -Größen herunter."}[lang]||"Customize the icon and download a ZIP package."):id==="pdf-compressor"?uiText(lang,"Note: the compressed copy turns each page into an image; text is no longer selectable.","Nota: a cópia comprimida transforma cada página numa imagem; o texto deixa de ser seleccionável."):id==="image-compressor"?uiText(lang,"WebP is recommended for smaller files. PNG is lossless and may not become smaller.","WebP é o formato recomendado para reduzir o tamanho. PNG mantém a qualidade sem perdas e pode não ficar mais pequeno."):labels.help;
 const faviconFaq={
  en:[["What is included in the package?","The package includes multi-size PNG files, SVG, ICO, an Apple Touch icon, a web manifest and HTML tags."],["Is the favicon generated on my device?","Yes. The favicon is generated in your browser and downloaded directly to your device."]],
  pt:[["Que ficheiros estão incluídos no pacote?","O pacote inclui PNG em vários tamanhos, SVG, ICO, ícone Apple Touch, manifesto web e etiquetas HTML."],["O favicon é criado no meu dispositivo?","Sim. A geração é feita no navegador e os ficheiros são descarregados directamente para o teu dispositivo."]],
  es:[["¿Qué incluye el paquete?","Incluye PNG en varios tamaños, SVG, ICO, icono Apple Touch, manifiesto web y etiquetas HTML."],["¿El favicon se crea en mi dispositivo?","Sí. El favicon se genera en el navegador y los archivos se descargan directamente en tu dispositivo."]],
  fr:[["Que contient le pack ?","Il comprend des PNG en plusieurs tailles, SVG, ICO, une icône Apple Touch, un manifeste web et les balises HTML."],["Le favicon est-il créé sur mon appareil ?","Oui. Le favicon est généré dans le navigateur et les fichiers sont téléchargés directement sur votre appareil."]],
  de:[["Was ist im Paket enthalten?","Das Paket enthält PNG-Dateien in mehreren Größen, SVG, ICO, ein Apple-Touch-Symbol, ein Webmanifest und HTML-Tags."],["Wird das Favicon auf meinem Gerät erstellt?","Ja. Das Favicon wird im Browser erstellt und die Dateien werden direkt auf dein Gerät heruntergeladen."]]
 };
 const toolSpecificFaqs={
  "qr-code-scanner":{
   en:[["Can I scan a QR code from an image?","Yes. Upload an image with a visible QR code, or use the camera if your browser supports camera access."],["Should I open a decoded link straight away?","Check the destination first and open only links you trust."]],
   pt:[["Posso ler um QR Code a partir de uma imagem?","Sim. Carrega uma imagem com um QR Code ou utiliza a câmara, se o navegador permitir o acesso."],["Devo abrir automaticamente o link detectado?","Não. Verifica primeiro o endereço e abre apenas ligações em que confias."]],
   es:[["¿Puedo leer un QR desde una imagen?","Sí. Sube una imagen con un código QR o utiliza la cámara si tu navegador permite el acceso."],["¿Debo abrir directamente el enlace detectado?","No. Comprueba primero el destino y abre solo enlaces en los que confíes."]],
   fr:[["Puis-je lire un QR code depuis une image ?","Oui. Importez une image contenant un QR code ou utilisez la caméra si votre navigateur y a accès."],["Faut-il ouvrir directement le lien détecté ?","Non. Vérifiez d’abord la destination et n’ouvrez que les liens fiables."]],
   de:[["Kann ich einen QR-Code aus einem Bild scannen?","Ja. Lade ein Bild mit sichtbarem QR-Code hoch oder nutze die Kamera, wenn dein Browser den Zugriff erlaubt."],["Soll ich einen erkannten Link sofort öffnen?","Nein. Prüfe zuerst das Ziel und öffne nur Links, denen du vertraust."]]
  },
  "qr-code-generator":{
   en:[["What can I encode in a QR code?","Create a QR code for a web link, text, email address or phone number."],["How can I share the QR code?","Preview the code, download it as a PNG image and add it to a page, message or printed material."]],
   pt:[["Que conteúdos posso colocar num QR Code?","Podes criar um QR Code para um link, texto, endereço de e-mail ou número de telefone."],["Como posso partilhar o QR Code?","Pré-visualiza o código, descarrega a imagem PNG e utiliza-a numa página, mensagem ou material impresso."]],
   es:[["¿Qué puedo incluir en un código QR?","Puedes crear un código QR para un enlace web, texto, correo electrónico o teléfono."],["¿Cómo puedo compartir el código QR?","Previsualiza el código, descárgalo como imagen PNG y añádelo a una página, mensaje o material impreso."]],
   fr:[["Que puis-je encoder dans un QR code ?","Créez un QR code pour un lien web, du texte, une adresse e-mail ou un numéro de téléphone."],["Comment partager le QR code ?","Prévisualisez le code, téléchargez-le en PNG puis ajoutez-le à une page, un message ou un support imprimé."]],
   de:[["Welche Inhalte kann ich in einen QR-Code schreiben?","Erstelle einen QR-Code für einen Weblink, Text, eine E-Mail-Adresse oder eine Telefonnummer."],["Wie kann ich den QR-Code teilen?","Sieh dir die Vorschau an, lade den Code als PNG herunter und füge ihn in eine Seite, Nachricht oder Drucksache ein."]]
  },
  "image-compressor":{
   en:[["Which image formats are supported?","You can use JPG, PNG, WebP, AVIF and HEIC/HEIF images. Available output choices are shown in the tool."],["Are my images uploaded to a server?","Image processing runs locally in your browser, so the selected image does not need to be uploaded to a Nexauren server."]],
   pt:[["Que formatos de imagem são suportados?","Podes utilizar imagens JPG, PNG, WebP, AVIF e HEIC/HEIF. As opções de saída aparecem na ferramenta."],["As imagens são enviadas para um servidor?","O processamento decorre localmente no navegador, sem necessidade de enviar a imagem para um servidor da Nexauren."]],
   es:[["¿Qué formatos de imagen se admiten?","Puedes usar imágenes JPG, PNG, WebP, AVIF y HEIC/HEIF. Las opciones de salida aparecen en la herramienta."],["¿Se suben mis imágenes a un servidor?","El procesamiento se realiza localmente en tu navegador, sin enviar la imagen a un servidor de Nexauren."]],
   fr:[["Quels formats d’image sont pris en charge ?","Vous pouvez utiliser des images JPG, PNG, WebP, AVIF et HEIC/HEIF. Les formats de sortie sont indiqués dans l’outil."],["Mes images sont-elles envoyées à un serveur ?","Le traitement s’effectue localement dans votre navigateur, sans devoir envoyer l’image vers un serveur Nexauren."]],
   de:[["Welche Bildformate werden unterstützt?","Du kannst JPG-, PNG-, WebP-, AVIF- und HEIC/HEIF-Bilder verwenden. Die verfügbaren Ausgabeformate werden im Tool angezeigt."],["Werden meine Bilder auf einen Server hochgeladen?","Die Verarbeitung erfolgt lokal im Browser. Das Bild muss nicht an einen Nexauren-Server gesendet werden."]]
  },
  "pdf-remove-pages":{
   en:[["How do I select pages to remove?","Enter page numbers separated by commas and use a hyphen for ranges, such as 2, 4-6."],["Will this change my original PDF?","No. The tool creates a new PDF with the selected pages removed; your original file remains unchanged."]],
   pt:[["Como selecciono as páginas que quero remover?","Introduz os números separados por vírgulas e utiliza um hífen para intervalos, por exemplo 2, 4-6."],["O PDF original é alterado?","Não. A ferramenta cria um novo PDF sem as páginas seleccionadas e mantém o ficheiro original intacto."]],
   es:[["¿Cómo selecciono las páginas que quiero eliminar?","Introduce los números separados por comas y usa un guion para indicar intervalos, por ejemplo 2, 4-6."],["¿Se modifica el PDF original?","No. La herramienta crea un PDF nuevo sin las páginas seleccionadas y conserva el archivo original."]],
   fr:[["Comment sélectionner les pages à supprimer ?","Saisissez les numéros séparés par des virgules et utilisez un trait d’union pour les plages, par exemple 2, 4-6."],["Le PDF d’origine est-il modifié ?","Non. L’outil crée un nouveau PDF sans les pages sélectionnées et conserve le fichier d’origine."]],
   de:[["Wie wähle ich die zu entfernenden Seiten aus?","Gib die Seitenzahlen durch Kommas getrennt ein und nutze einen Bindestrich für Bereiche, zum Beispiel 2, 4-6."],["Wird die ursprüngliche PDF-Datei verändert?","Nein. Das Tool erstellt eine neue PDF-Datei ohne die ausgewählten Seiten und lässt das Original unverändert."]]
  }
 };
 const faqItems=toolSpecificFaqs[id]?.[lang]||(id==="favicon-generator"?(faviconFaq[lang]||faviconFaq.en):kind==="image"?[
  [pt?"As imagens são enviadas para um servidor?":"Are my images uploaded to a server?",pt?"Não. Esta ferramenta processa a imagem no navegador do teu dispositivo.":"No. This tool processes the image in your browser on your device."],
  [pt?"Que formatos posso descarregar?":"Which output formats are available?",id==="image-base64"?uiText(lang,"The result is a Base64 data URL that you can copy.","O resultado é uma data URL Base64 que podes copiar."):id.startsWith("image-")&&["image-rotate","image-flip","image-grayscale","image-invert"].includes(id)?uiText(lang,"The editing operations export a PNG image.","As operações de edição exportam uma imagem PNG."):pt?"Os formatos disponíveis dependem das opções da ferramenta; confirma o formato antes de exportar.":"Available formats depend on the tool options; check the selected format before exporting."]
 ]:kind==="pdf"?[
  [pt?"O ficheiro PDF original é alterado?":"Is my original PDF changed?",pt?"Não. O resultado é criado como um novo ficheiro e o original permanece no teu dispositivo.":"No. The result is created as a new file and the original stays on your device."],
  [pt?"Como indico páginas específicas?":"How do I select specific pages?",pt?"Usa números separados por vírgulas e intervalos com hífen, por exemplo 2, 4-6. Para reordenar, indica a sequência completa.":"Use comma-separated page numbers and hyphenated ranges such as 2, 4-6. To reorder pages, enter the complete new sequence."]
 ]:kind==="audio"?[
  [pt?"Que formatos de áudio são aceites?":"Which audio formats are supported?",pt?"A compatibilidade depende dos codecs do navegador. Escolhe um formato que o teu navegador consiga reproduzir; o resultado é exportado em WAV.":"Support depends on your browser's available codecs. Choose a format your browser can play; the edited result is exported as WAV."],
  [pt?"Existe limite de ficheiro?":"Is there a file size limit?",pt?"Sim. Para proteger a memória do dispositivo, o limite é 25 MB e 5 minutos por operação.":"Yes. To protect device memory, each operation is limited to 25 MB and 5 minutes."]
 ]:tool.category==="dates"?[
  [pt?"Que calendário é utilizado?":"Which calendar is used?",pt?"Os cálculos utilizam o calendário gregoriano e datas ISO; as diferenças são calculadas em dias de calendário UTC.":"Calculations use the Gregorian calendar and ISO dates; date differences are based on UTC calendar days."],
  [pt?"Preciso de instalar alguma coisa?":"Do I need to install anything?",pt?"Não. O cálculo é feito directamente no navegador.":"No. Calculations run directly in your browser."]
 ]:tool.category==="colors"?[
  [pt?"O resultado pode ser usado em CSS?":"Can I use the result in CSS?",pt?"Sim. As ferramentas de cores apresentam valores HEX, RGB ou declarações CSS que podes copiar para o teu projecto.":"Yes. Color tools return HEX, RGB or CSS declarations that you can copy into your project."],
  [pt?"O verificador de contraste segue WCAG?":"Does the contrast checker use WCAG?",pt?"Apresenta a relação de contraste e compara-a com os limiares WCAG AA e AAA.":"It reports the contrast ratio and compares it with WCAG AA and AAA thresholds."]
 ]:[
  [pt?"Preciso de instalar algum programa?":"Do I need to install software?",pt?"Não. Esta ferramenta funciona directamente no navegador.":"No. This tool works directly in your browser."],
  [pt?"A Nexauren guarda os dados que introduzo?":"Does Nexauren store the data I enter?",pt?"Esta operação é executada localmente no navegador e não exige uma conta.":"This operation runs locally in your browser and does not require an account."]
 ]);
 const capabilitySteps={
  en:{
   image:["Add an image","Choose format and quality","Preview and download"],
   pdf:["Choose a PDF","Set pages or processing options","Review and export the PDF"],
   qr:["Enter the QR content","Customise the code","Preview and export"],
   audio:["Choose an audio file","Adjust the audio operation","Listen and export"],
   text:["Paste your content","Choose the text operation","Review and copy the result"],
   developer:["Enter your data or code","Choose the validation or transform","Inspect and copy the output"],
   generators:["Set the generation options","Create a new result","Copy or download it"],
   calculators:["Enter the values","Review the calculation inputs","Get the calculated result"],
   colors:["Choose your colours","Adjust the colour settings","Copy the values or CSS"],
   dates:["Enter the date or time","Choose the calculation","Review the converted result"]
  },
  pt:{
   image:["Adiciona uma imagem","Escolhe o formato e a qualidade","Pré-visualiza e descarrega"],
   pdf:["Escolhe um PDF","Define páginas ou opções","Revê e exporta o PDF"],
   qr:["Introduz o conteúdo do QR","Personaliza o código","Pré-visualiza e exporta"],
   audio:["Escolhe um ficheiro de áudio","Ajusta a operação de áudio","Ouve e exporta"],
   text:["Cola o teu conteúdo","Escolhe a operação de texto","Revê e copia o resultado"],
   developer:["Introduz os dados ou código","Escolhe a validação ou transformação","Analisa e copia o resultado"],
   generators:["Define as opções de geração","Cria um novo resultado","Copia ou descarrega"],
   calculators:["Introduz os valores","Confirma os dados do cálculo","Obtém o resultado calculado"],
   colors:["Escolhe as cores","Ajusta as opções de cor","Copia os valores ou CSS"],
   dates:["Introduz a data ou hora","Escolhe o cálculo","Revê o resultado convertido"]
  },
  es:{
   image:["Añade una imagen","Elige formato y calidad","Previsualiza y descarga"],
   pdf:["Elige un PDF","Define páginas u opciones","Revisa y exporta el PDF"],
   qr:["Introduce el contenido QR","Personaliza el código","Previsualiza y exporta"],
   audio:["Elige un archivo de audio","Ajusta la operación","Escucha y exporta"],
   text:["Pega tu contenido","Elige la operación de texto","Revisa y copia el resultado"],
   developer:["Introduce datos o código","Elige la validación o transformación","Inspecciona y copia el resultado"],
   generators:["Define las opciones","Genera un nuevo resultado","Copia o descarga"],
   calculators:["Introduce los valores","Revisa los datos","Obtén el resultado calculado"],
   colors:["Elige los colores","Ajusta las opciones","Copia los valores o CSS"],
   dates:["Introduce la fecha u hora","Elige el cálculo","Revisa el resultado"]
  },
  fr:{
   image:["Ajoutez une image","Choisissez le format et la qualité","Prévisualisez et téléchargez"],
   pdf:["Choisissez un PDF","Définissez les pages ou options","Vérifiez et exportez le PDF"],
   qr:["Saisissez le contenu QR","Personnalisez le code","Prévisualisez et exportez"],
   audio:["Choisissez un fichier audio","Réglez l’opération audio","Écoutez et exportez"],
   text:["Collez votre contenu","Choisissez l’opération de texte","Vérifiez et copiez le résultat"],
   developer:["Saisissez les données ou le code","Choisissez la validation ou transformation","Inspectez et copiez le résultat"],
   generators:["Réglez les options","Générez un résultat","Copiez ou téléchargez"],
   calculators:["Saisissez les valeurs","Vérifiez les données","Obtenez le résultat du calcul"],
   colors:["Choisissez les couleurs","Réglez les options","Copiez les valeurs ou CSS"],
   dates:["Saisissez la date ou l’heure","Choisissez le calcul","Vérifiez le résultat"]
  },
  de:{
   image:["Bild hinzufügen","Format und Qualität wählen","Vorschau ansehen und laden"],
   pdf:["PDF auswählen","Seiten oder Optionen festlegen","PDF prüfen und exportieren"],
   qr:["QR-Inhalt eingeben","Code anpassen","Vorschau ansehen und exportieren"],
   audio:["Audiodatei auswählen","Audioverarbeitung einstellen","Anhören und exportieren"],
   text:["Inhalt einfügen","Textfunktion auswählen","Ergebnis prüfen und kopieren"],
   developer:["Daten oder Code eingeben","Validierung oder Umwandlung wählen","Ausgabe prüfen und kopieren"],
   generators:["Optionen festlegen","Neues Ergebnis erzeugen","Kopieren oder herunterladen"],
   calculators:["Werte eingeben","Eingaben prüfen","Berechnetes Ergebnis erhalten"],
   colors:["Farben auswählen","Farbeinstellungen anpassen","Werte oder CSS kopieren"],
   dates:["Datum oder Uhrzeit eingeben","Berechnung auswählen","Ergebnis prüfen"]
  }
 };
 const scannerCapabilitySteps={
  en:["Choose the camera or upload an image","Scan the QR code","Review, copy or open the result"],
  pt:["Escolhe a câmara ou adiciona uma imagem","Lê o QR Code","Revê, copia ou abre o resultado"],
  es:["Elige la cámara o sube una imagen","Escanea el código QR","Revisa, copia o abre el resultado"],
  fr:["Choisissez la caméra ou importez une image","Scannez le code QR","Vérifiez, copiez ou ouvrez le résultat"],
  de:["Kamera wählen oder ein Bild hochladen","QR-Code scannen","Ergebnis prüfen, kopieren oder öffnen"]
 };
 const capabilityLabels=tool.id==="qr-code-scanner"
  ?(scannerCapabilitySteps[lang]||scannerCapabilitySteps.en)
  :(capabilitySteps[lang]||capabilitySteps.en)[kind]||((capabilitySteps[lang]||capabilitySteps.en).text);
 const steps=capabilityLabels;
 const stepPrefix=({en:"Step",pt:"Passo",es:"Paso",fr:"Étape",de:"Schritt"})[lang]||"Step";
 const howToSchema={"@context":"https://schema.org","@type":"HowTo","name":seo?.h1||name,"description":seo?.description||desc,"inLanguage":localeCode(lang),"step":steps.map((item,index)=>({"@type":"HowToStep","position":index+1,"name":stepPrefix+" "+(index+1),"text":item}))};
 const guideNote=({
  en:"Processing runs in your browser. Always review the result before using or sharing it.",
  pt:"O processamento decorre no teu navegador. Confirma sempre o resultado antes de o utilizares ou partilhares.",
  es:"El procesamiento se realiza en tu navegador. Revisa siempre el resultado antes de utilizarlo o compartirlo.",
  fr:"Le traitement s’effectue dans votre navigateur. Vérifiez toujours le résultat avant de l’utiliser ou de le partager.",
  de:"Die Verarbeitung erfolgt in deinem Browser. Prüfe das Ergebnis, bevor du es verwendest oder teilst."
 })[lang]||"Processing runs in your browser. Always review the result before using or sharing it.";

 const capabilityStrip='<div class="studio-capability-strip" aria-label="'+uiText(lang,"Tool workflow","Etapas desta ferramenta")+'">'+capabilityLabels.map((label,index)=>'<div><b>0'+(index+1)+'</b><span>'+esc(label)+'</span></div>').join("")+'</div>';
 const faqMarkup='<section class="tool-faq"><span class="studio-kicker">'+uiText(lang,"FREQUENT QUESTIONS","DÚVIDAS FREQUENTES")+'</span><h2>'+uiText(lang,"Questions about this tool","Perguntas sobre esta ferramenta")+'</h2>'+faqItems.map(item=>'<details><summary>'+esc(item[0])+'</summary><p>'+esc(item[1])+'</p></details>').join("")+'</section>';
 const faqSchema={"@context":"https://schema.org","@type":"FAQPage","mainEntity":faqItems.map(item=>({"@type":"Question","name":item[0],"acceptedAnswer":{"@type":"Answer","text":item[1]}}))};
 const guide='<section class="tool-guide"><span class="studio-kicker">'+uiText(lang,"HOW TO USE","GUIA DE UTILIZAÇÃO")+'</span><h2>'+uiText(lang,"How to use: ","Como utilizar: ")+(seo?.h1||name)+'</h2><p>'+esc(seo?.intro||seo?.description||desc)+'</p><ol>'+steps.map(s=>'<li>'+esc(s)+'</li>').join("")+'</ol><p class="tool-guide-note">'+guideNote+'</p><nav class="studio-related" aria-label="'+uiText(lang,"Related tools","Ferramentas relacionadas")+'">'+tools.filter(t=>t.category===tool.category&&t.id!==tool.id).slice(0,4).map(t=>'<a href="'+prefix(lang)+t.path+'/">'+esc(toolName(t,lang))+' ↗</a>').join("")+'</nav></section>'+faqMarkup+'<script type="application/ld+json">'+JSON.stringify([howToSchema,faqSchema]).replace(/</g,"\\u003c")+'</script>';
 return head(seo?.title||name+" | Nexauren",seo?.description||desc,canonical,lang)+
 '<body>'+header(lang,"tools")+
 '<main id="main" class="studio-page studio-tool-page" data-tool-id="'+id+'" data-tool-kind="'+kind+'">'+
 '<nav class="studio-breadcrumb" aria-label="'+uiText(lang,"Breadcrumb","Caminho de navegação")+'"><a href="'+prefix(lang)+'/">'+labels.home+'</a><span>›</span><a href="'+(prefix(lang)+"/tools/")+'">'+labels.tools+'</a><span>›</span><a href="'+(prefix(lang))+"/tools/"+tool.category+'/">'+esc(categoryName)+'</a><span>›</span><span aria-current="page">'+esc(name)+'</span></nav>'+
 '<header class="studio-page-heading"><span class="studio-tool-hero-icon">'+iconMarkup(kind,id)+'</span><div><span class="studio-kicker">NEXAUREN / '+esc(categoryName)+'</span><h1>'+esc(seo?.h1||name)+'</h1><p>'+esc(seo?.description||desc)+'</p></div><span class="studio-free-label">✓ '+uiText(lang,"FREE","GRÁTIS")+'</span></header>'+
 capabilityStrip+
 '<div class="studio-tool-layout"><section class="studio-panel"><div class="studio-panel-heading"><div><span class="studio-kicker">01 / '+uiText(lang,"YOUR INPUT","OS TEUS DADOS")+'</span><h2>'+uiText(lang,"Set up the tool","Configura a ferramenta")+'</h2></div><span class="studio-local-pill">● '+labels.local+'</span></div>'+
 '<form data-tool-form>'+input+paramHtml(id,lang)+camera+'<div class="studio-progress"><div class="studio-progress-meta"><span data-progress-label>'+labels.ready+'</span><b data-progress-value>0%</b></div><div class="studio-progress-track"><span data-progress-bar></span></div></div><button class="studio-primary run-button" type="submit"><span data-run-label>'+labels.run+'</span><span aria-hidden="true">↗</span></button><p class="studio-privacy-note">◈ '+esc(help)+'</p></form></section>'+
 '<section class="studio-panel studio-result-panel"><div class="studio-panel-heading"><div><span class="studio-kicker">02 / '+uiText(lang,"YOUR RESULT","RESULTADO")+ '</span><h2>'+labels.result+'</h2></div><span class="studio-result-status" data-result-badge>'+labels.ready+'</span></div><div class="studio-empty" data-result-empty><span>'+iconMarkup("generators")+'</span><p>'+labels.empty+'</p></div><div class="studio-preview" data-result-preview hidden><img data-result-image alt="Processed result"></div><pre class="studio-output" data-tool-output hidden></pre><div class="studio-download" data-download-row hidden><div><b>'+labels.download+'</b><small data-download-name></small></div><a class="studio-download-link" data-download href="#" download>'+labels.download+' ↓</a></div><div class="studio-result-actions"><button type="button" class="studio-secondary" data-copy disabled>'+labels.copy+'</button><button type="button" class="studio-secondary" data-reset>'+labels.reset+'</button></div><p class="studio-error" data-tool-error hidden role="alert"></p></section></div>'+
 '<div class="studio-trust"><span>✓ '+labels.local+'</span><span>✓ '+uiText(lang,"No installation","Sem instalação")+'</span><span>✓ '+uiText(lang,"Local privacy","Privacidade local")+'</span></div>'+guide+'</main>'+footer(lang).replace("</body>",'<script src="/tools-engine.js" defer></script></body>');
}
function infoPage(slug,lang){
 const pt=lang==="pt";
 const pages={
  about:{title:pt?"Sobre a Nexauren":"About Nexauren",desc:pt?"Conhece a plataforma, os produtos digitais e os princípios que orientam o trabalho da Nexauren.":"Learn about the Nexauren platform, its digital products and the principles behind its work.",sections:pt?[
   ["O que é a Nexauren","A Nexauren é um projecto digital independente iniciado em Moçambique, com ambição de criar produtos úteis para pessoas em diferentes países. Reúne ferramentas online e conteúdo prático sobre tecnologia.","O objectivo é tornar tarefas digitais mais acessíveis, com interfaces claras, informação compreensível e atenção ao funcionamento real dos produtos."],
   ["O que construímos","As ferramentas online ajudam a realizar tarefas como trabalhar com documentos, imagens, texto, códigos QR e outros conteúdos digitais. A plataforma concentra-se em ferramentas online, cada uma com instruções claras e funcionalidades práticas.","Damos prioridade a experiências úteis no navegador e melhoramo-las através de testes e feedback."],
   ["Uma criação independente","A Nexauren foi criada por uma única pessoa e continua a ser um projecto independente. O trabalho reúne planeamento, design, programação, testes e evolução dos produtos. Não é uma grande empresa com uma equipa numerosa: é uma iniciativa construída com trabalho prático, aprendizagem contínua e melhorias por etapas."],
   ["Como trabalhamos","A plataforma evolui por etapas. Testamos funcionalidades, corrigimos problemas e procuramos explicar o que cada produto faz e quais são os seus limites.","A Nexauren não promete resultados que ainda não foram verificados. Quando uma função depende de um serviço externo, procuramos deixar essa dependência clara."]
  ]:[
   ["What Nexauren is","Nexauren is an independent digital project started in Mozambique, with the ambition to build useful products for people in different countries. It brings together online tools, Android apps and practical technology content.","The goal is to make everyday digital tasks more accessible through clear interfaces, understandable information and attention to how products actually work."],
   ["What we build","Our online tools help with tasks involving documents, images, text, QR codes and other digital content. The platform focuses on browser-based tools, each maintained with clear guidance and practical features.","We prioritise useful browser-based experiences and improve them through testing and feedback."],
   ["An independent creation","Nexauren was created by one person and remains an independent project. The work brings together planning, design, programming, testing and product development. It is not a large company with a sizeable team; it is an initiative built through hands-on work, continuous learning and step-by-step improvements."],
   ["How we work","The platform develops in stages. We test features, fix issues and aim to explain what each product does and where its limits are.","Nexauren does not promise results that have not been verified. When a feature depends on an external service, we aim to make that dependency clear."]
  ]},
  story:{title:pt?"A história da Nexauren":"The Nexauren story",desc:pt?"Uma história real de curiosidade, trabalho solitário, aprendizagem, dúvidas e vontade de construir tecnologia a partir de Moçambique.":"A real story of curiosity, working independently, learning, uncertainty and the ambition to build technology from Mozambique.",sections:pt?[
   ["Antes de existir uma marca, existia uma vontade","Antes de haver um site com várias páginas, aplicações publicadas ou ferramentas online, havia uma pergunta simples: será que consigo aprender a construir tecnologia e transformar as minhas ideias em algo que outras pessoas possam usar? A Nexauren nasceu dessa vontade. Não começou como uma grande empresa, nem com um escritório ou uma equipa. Começou como um projecto pessoal, com experiências pequenas e a decisão de continuar a aprender."],
   ["Uma pessoa. Uma visão em construção.","A Nexauren foi criada por uma única pessoa. Não há uma grande equipa escondida por trás da marca, nem dezenas de funcionários a trabalhar em silêncio. As ideias, o planeamento, o design, a programação, os testes, as publicações e as decisões fazem parte de um percurso independente. É um projecto construído com trabalho prático, persistência e melhorias contínuas."],
   ["Aprender enquanto se constrói","Há uma parte desta história que não aparece nas capturas de ecrã: a Nexauren está a ser construída através de pesquisa, prática e aprendizagem contínua. Cada produto exige decisões, experiências e correcções. Aprender a escolher prioridades, dividir uma ideia grande em tarefas pequenas e aceitar que alguns resultados levam tempo também faz parte de construir a Nexauren."],
   ["O trabalho invisível","Uma aplicação publicada parece, por fora, apenas um ícone e um botão para instalar. Mas antes disso existem nomes, interfaces, permissões, erros, testes, versões, compatibilidade e muitas decisões pequenas. O mesmo acontece com o site: uma página bonita ainda precisa de ligações correctas, traduções, ferramentas que funcionem, autenticação segura e informação honesta. É esse trabalho menos visível que transforma uma ideia num produto utilizável."],
   ["A parte difícil também faz parte","Houve momentos de entusiasmo quando uma funcionalidade começou finalmente a funcionar. Também houve frustração quando uma alteração não apareceu no site, quando uma instalação falhou ou quando um serviço externo bloqueou uma operação. Há dúvidas sobre o que construir primeiro e sobre como chegar às pessoas que poderiam beneficiar dos produtos. A história não é uma sequência perfeita de vitórias. É feita de tentativas, correcções, pausas, decisões difíceis e recomeços."],
   ["O que dá sentido a continuar","O objectivo não é criar aplicações só para aumentar uma lista de produtos. É desenvolver ferramentas e experiências que resolvam problemas concretos, explicar tecnologia de forma acessível e provar que uma ideia pode crescer através de aprendizagem e consistência. Cada utilizador que encontra uma ferramenta útil, cada aplicação que chega a um telemóvel e cada problema que conseguimos corrigir dão um motivo prático para continuar."],
   ["Moçambique é o ponto de partida, não o limite","A Nexauren começou em Moçambique e quer continuar a criar oportunidades a partir daqui. Mas a ambição não termina nas fronteiras do país. Os produtos devem ser compreensíveis, úteis e acessíveis a pessoas de diferentes lugares. Isso exige tradução cuidada, respeito por diferentes necessidades e atenção à qualidade — não basta trocar algumas palavras e chamar o projecto de internacional."],
   ["Uma visão grande, construída com calma","Existem ideias para novas aplicações, ferramentas e serviços, mas não é necessário construir tudo ao mesmo tempo. A prioridade é fortalecer o que já existe, corrigir o que falha, ouvir os utilizadores e desenvolver cada nova ideia no seu próprio ritmo. Crescer devagar, com fundamentos sólidos, é melhor do que prometer muito e deixar partes inacabadas."],
   ["Esta história ainda está a ser escrita","A Nexauren ainda está no início do seu percurso. Não se apresenta como uma história de sucesso concluída, nem promete resultados que ainda não alcançou. É um projecto independente, em desenvolvimento, feito por uma pessoa que está a aprender enquanto constrói. O próximo capítulo será decidido pelo trabalho, pelas melhorias e pela confiança que conseguir conquistar."]
  ]:[
   ["Before there was a brand, there was an ambition","Before there was a website with many pages, published apps or online tools, there was a simple question: could I learn to build technology and turn my ideas into something other people could use? Nexauren grew from that ambition. It did not begin as a large company, with an office or a team. It began as a personal project, a series of small experiments and a decision to keep learning."],
   ["One person. One developing vision.","Nexauren was created by one person. There is no large team hidden behind the brand and no crowd of employees quietly doing the work. Ideas, planning, design, programming, testing, publishing and decisions are part of an independent journey. It is a project built through practical work, persistence and continuous improvement."],
   ["Learning while building","There is a part of this story that screenshots cannot show: Nexauren is built through research, practice and continuous learning. Every product requires decisions, experiments and corrections. Learning to choose priorities, break a large idea into smaller tasks and accept that some results take time is also part of building Nexauren."],
   ["The work people do not see","A published app may look like an icon and an install button. Before that, there are names, interfaces, permissions, errors, tests, releases, compatibility and many small decisions. The same is true of the website: a beautiful page still needs working links, translations, reliable tools, secure authentication and honest information. That less visible work is what turns an idea into something people can actually use."],
   ["The difficult parts belong to the story too","There have been moments of excitement when a feature finally worked. There has also been frustration when a change did not appear on the website, an installation failed or an external service blocked an operation. There are questions about what to build first and how to reach the people who might benefit from these products. This story is not a perfect sequence of wins. It includes attempts, corrections, pauses, difficult decisions and fresh starts."],
   ["What makes continuing worthwhile","The goal is not to build apps just to make a longer product list. It is to create tools and experiences that solve practical problems, explain technology accessibly and show how an idea can grow through learning and consistency. Every user who finds a useful tool, every app that reaches a phone and every problem we manage to fix gives the project a practical reason to continue."],
   ["Mozambique is the starting point, not the limit","Nexauren began in Mozambique and wants to keep creating opportunities from here. But its ambition does not stop at the country's borders. Products should be understandable, useful and accessible to people in different places. That requires careful translation, respect for different needs and attention to quality; changing a few words is not enough to make a project international."],
   ["A big vision, built carefully","There are ideas for new tools and improvements, but everything does not need to be built at once. The priority is to strengthen what already exists, fix what is broken, listen to users and develop each new idea at its own pace. Growing more slowly with solid foundations is better than promising too much and leaving unfinished pieces behind."],
   ["This story is still being written","Nexauren is still at the beginning of its journey. This is not presented as a completed success story, and it does not promise results it has not achieved. It is an independent project, still developing, built by one person who is learning while creating. The next chapter will be shaped by the work, the improvements and the trust it earns."]
  ]},
  contact:{title:pt?"Contacto":"Contact",desc:pt?"Entra em contacto com a Nexauren para suporte, sugestões, colaboração ou pedidos de desenvolvimento.":"Contact Nexauren about support, feedback, collaboration or custom app development.",sections:pt?[
   ["Suporte e feedback","Para comunicar um problema, indica o nome da ferramenta ou aplicação, a versão utilizada, o dispositivo e os passos que reproduzem o problema. Não envies palavras-passe, códigos de autenticação nem documentos pessoais."],
   ["Colaboração e projectos","Para apresentar uma ideia de colaboração ou solicitar uma aplicação personalizada, descreve o objectivo, as funcionalidades principais, a plataforma e o prazo pretendido."],
   ["E-mail","Podes escrever para nexaurenstore@gmail.com. As mensagens são analisadas e respondidas conforme a disponibilidade."]
  ]:[
   ["Support and feedback","When reporting an issue, include the tool or app name, version, device and steps to reproduce it. Do not send passwords, authentication codes or personal documents."],
   ["Collaboration and projects","For collaboration or a custom app request, describe the goal, main features, target platform and preferred deadline."],
   ["Email","You can write to nexaurenstore@gmail.com. Messages are reviewed and answered as availability allows."]
  ]},
  privacy:{title:pt?"Política de privacidade":"Privacy policy",desc:pt?"Explica que dados podem ser tratados quando visitas o site, utilizas ferramentas ou crias uma conta Nexauren.":"Explains what information may be processed when you visit the site, use tools or create a Nexauren account.",sections:pt?[
   ["1. Âmbito e contacto","Esta política descreve as práticas de privacidade do site Nexauren Story e dos serviços apresentados em nexaurenstory.com. Para questões ou pedidos relacionados com dados, contacta nexaurenstore@gmail.com."],
   ["2. Dados de conta","Quando crias uma conta, o Firebase Authentication pode processar o teu endereço de e-mail, identificador de utilizador, nome, fotografia de perfil e fornecedor de autenticação. Se utilizares a conta, o Firestore pode guardar favoritos, actividade recente e dados necessários às funcionalidades que pedires, como códigos QR dinâmicos."],
   ["3. Ferramentas e ficheiros","As ferramentas compatíveis com processamento local executam operações no navegador e não precisam de enviar o ficheiro para a Nexauren. Algumas funcionalidades ligadas a uma conta ou a serviços externos podem transmitir os dados necessários para funcionar. Consulta a página de cada ferramenta antes de enviares informação sensível. Mantém sempre uma cópia dos originais."],
   ["4. Fornecedores externos","O Firebase, fornecido pela Google, suporta autenticação e armazenamento de dados de conta. O site pode também carregar serviços da Google, incluindo serviços de medição ou publicidade, quando activados. Esses fornecedores tratam dados segundo as suas próprias políticas e configurações."],
   ["5. Cookies e armazenamento","O navegador pode guardar preferências, estado de sessão e dados técnicos necessários ao funcionamento. Serviços de terceiros podem utilizar cookies ou tecnologias semelhantes. Consulta a Política de Cookies para mais detalhes."],
   ["6. Utilização e partilha","Os dados são utilizados para disponibilizar funcionalidades, manter sessões, proteger serviços, responder a pedidos e corrigir problemas. Não vendemos dados pessoais. Os dados podem ser processados pelos fornecedores técnicos indicados ou divulgados quando a lei o exigir."],
   ["7. Conservação e segurança","Os dados são conservados enquanto forem necessários para a finalidade para que foram recolhidos ou até ser pedida a sua eliminação, quando aplicável. Aplicamos medidas técnicas razoáveis, mas nenhum serviço ligado à Internet pode garantir segurança absoluta."],
   ["8. Os teus pedidos","Podes solicitar informação, correcção ou eliminação dos dados da tua conta através de nexaurenstore@gmail.com. Para proteger a conta, poderemos pedir confirmação de que és o titular. A eliminação pode depender dos registos que tenhamos de conservar por obrigação legal."],
   ["9. Crianças e adolescentes","O site não procura recolher deliberadamente dados de crianças sem a participação adequada de um responsável. Se acreditas que foram fornecidos dados de uma criança de forma indevida, contacta-nos para análise."],
   ["10. Actualizações","Esta política pode ser actualizada quando os produtos, fornecedores ou requisitos legais mudarem. A data indicada no início da página identifica a revisão mais recente."]
  ]:[
   ["1. Scope and contact","This policy describes the privacy practices of Nexauren Story and the services presented at nexaurenstory.com. For privacy questions or data requests, contact nexaurenstore@gmail.com."],
   ["2. Account information","When you create an account, Firebase Authentication may process your email address, user identifier, name, profile photo and sign-in provider. If you use account features, Firestore may store favourites, recent activity and information needed for features you request, such as dynamic QR codes."],
   ["3. Tools and files","Tools that support local processing run operations in your browser and do not need to upload the file to Nexauren. Some account-linked or external-service features may transmit the information required to operate. Review each tool page before submitting sensitive information. Keep copies of your originals."],
   ["4. External providers","Firebase, provided by Google, supports authentication and account data storage. The site may also load Google services, including measurement or advertising services, when enabled. Those providers process information under their own policies and settings."],
   ["5. Cookies and browser storage","Your browser may store preferences, session state and technical data required for the site to work. Third-party services may use cookies or similar technologies. See the Cookie Policy for details."],
   ["6. Use and sharing","Information is used to provide features, maintain sessions, protect services, respond to requests and fix issues. We do not sell personal information. Data may be processed by the technical providers described here or disclosed when required by law."],
   ["7. Retention and security","Information is retained while needed for its stated purpose or until deletion is requested, where applicable. We use reasonable technical measures, but no internet service can guarantee absolute security."],
   ["8. Your requests","You may request access, correction or deletion of account data through nexaurenstore@gmail.com. To protect the account, we may ask you to confirm ownership. Deletion may be limited by records we must retain under applicable law."],
   ["9. Children and teenagers","The site does not seek to knowingly collect children's information without appropriate involvement from a responsible adult. If you believe a child's information was provided improperly, contact us for review."],
   ["10. Updates","This policy may change as products, providers or legal requirements change. The date shown at the top of the page identifies the latest revision."]
  ]},
  cookies:{title:pt?"Política de Cookies":"Cookie policy",desc:pt?"Informa como o Nexauren Story utiliza cookies, armazenamento do navegador e serviços de terceiros.":"Describes how Nexauren Story uses cookies, browser storage and third-party services.",sections:pt?[
   ["O que são cookies","Cookies são pequenos ficheiros que um site ou fornecedor externo pode guardar no navegador. Tecnologias semelhantes incluem armazenamento local e identificadores de sessão."],
   ["Como os utilizamos","A Nexauren pode utilizar armazenamento do navegador para manter preferências, estado de autenticação e funcionalidades essenciais. O Firebase Authentication pode utilizar mecanismos de armazenamento para manter a sessão da conta."],
   ["Serviços Google e publicidade","O site inclui código de serviços Google e pode apresentar publicidade quando a conta e o site forem aprovados e os anúncios estiverem activos. A Google e os seus parceiros podem utilizar cookies ou tecnologias semelhantes para apresentar, medir e limitar anúncios, de acordo com as definições aplicáveis."],
   ["Como gerir","Podes gerir ou apagar cookies nas definições do navegador. Bloquear todo o armazenamento pode impedir o funcionamento da sessão, das preferências ou de algumas funcionalidades. As opções de publicidade também podem estar disponíveis nas definições da tua conta Google."]
  ]:[
   ["What cookies are","Cookies are small files that a website or an external provider may store in your browser. Similar technologies include local storage and session identifiers."],
   ["How we use them","Nexauren may use browser storage to remember preferences, authentication state and essential features. Firebase Authentication may use storage mechanisms to keep your account session active."],
   ["Google services and advertising","The site includes Google service code and may show advertising when the account and site are approved and ads are enabled. Google and its partners may use cookies or similar technologies to serve, measure and limit ads, subject to applicable settings."],
   ["Managing your choices","You can manage or delete cookies in your browser settings. Blocking all storage may affect sign-in, preferences or some features. Advertising controls may also be available in your Google account settings."]
  ]},
  terms:{title:pt?"Termos de utilização":"Terms of use",desc:pt?"Condições gerais para utilizar o site, as ferramentas e as aplicações Nexauren.":"General conditions for using the Nexauren website, tools and apps.",sections:pt?[
   ["1. Aceitação","Ao aceder ao Nexauren Story, concordas em utilizar o site de forma responsável e em respeitar estes termos. Se não concordares, deixa de utilizar os serviços."],
   ["2. Utilização permitida","Não podes utilizar a plataforma para actividades ilegais, fraude, abuso, violação de direitos, distribuição de software malicioso ou interferência com os serviços. És responsável pelos conteúdos que introduzes e pelos destinos que associas aos teus códigos QR."],
   ["3. Ferramentas e resultados","As ferramentas são disponibilizadas para conveniência. A disponibilidade e compatibilidade podem variar conforme o navegador, dispositivo, formato e tamanho dos ficheiros. Confirma resultados importantes e conserva os ficheiros originais. Não dependas de uma ferramenta para decisões críticas sem verificação independente."],
   ["4. Contas","És responsável por manter a confidencialidade das tuas credenciais e por utilizar um endereço de e-mail a que tenhas acesso. A Nexauren pode limitar ou suspender o acesso quando detectar utilização abusiva ou riscos de segurança."],
   ["5. Propriedade intelectual","A marca, os elementos visuais, o código e os conteúdos próprios da Nexauren permanecem protegidos pelos direitos aplicáveis. Não copies, revendas ou redistribuas elementos protegidos sem autorização. Os teus ficheiros e conteúdos continuam a ser teus."],
   ["6. Serviços de desenvolvimento","Os pedidos de aplicações personalizadas são apenas pedidos de consulta. Nenhum formulário, e-mail ou conversa inicia automaticamente um projecto ou cria uma obrigação de pagamento. O trabalho só começa depois de existir uma proposta escrita com escopo, preço, prazo, entregáveis, revisões e condições de pagamento, aceite pelas partes e formalizada por quem tenha capacidade legal para o fazer."],
   ["7. Serviços externos","O site pode depender de fornecedores externos, como Google e Firebase. A disponibilidade desses fornecedores está sujeita aos respectivos termos e políticas."],
   ["8. Limites e alterações","Os serviços são fornecidos conforme a disponibilidade, sem garantia de funcionamento ininterrupto ou de adequação a todas as necessidades. Podemos corrigir, alterar ou retirar funcionalidades e actualizar estes termos."],
   ["9. Contacto","Questões sobre estes termos podem ser enviadas para nexaurenstore@gmail.com."]
  ]:[
   ["1. Acceptance","By accessing Nexauren Story, you agree to use the site responsibly and follow these terms. Stop using the services if you do not agree."],
   ["2. Permitted use","You may not use the platform for illegal activity, fraud, abuse, rights violations, malware distribution or interference with services. You are responsible for the content you submit and the destinations you assign to your QR codes."],
   ["3. Tools and results","Tools are provided for convenience. Availability and compatibility may vary by browser, device, file format and file size. Verify important results and keep original files. Do not rely on a tool for critical decisions without independent checking."],
   ["4. Accounts","You are responsible for keeping your credentials secure and using an email address you can access. Nexauren may limit or suspend access when abusive use or security risks are detected."],
   ["5. Intellectual property","Nexauren's brand, visual assets, code and original content remain protected by applicable rights. Do not copy, resell or redistribute protected material without permission. Your files and content remain yours."],
   ["6. Custom development services","Requests for custom applications are enquiries only. No form, email or conversation automatically starts a project or creates a payment obligation. Work begins only after a written proposal defines scope, price, timeline, deliverables, revisions and payment terms, and the proposal is accepted and formalised by parties legally able to do so."],
   ["7. External services","The site may rely on external providers such as Google and Firebase. Their availability is subject to their respective terms and policies."],
   ["8. Limits and changes","Services are provided as available, without a guarantee of uninterrupted operation or suitability for every purpose. We may fix, change or remove features and update these terms."],
   ["9. Contact","Questions about these terms can be sent to nexaurenstore@gmail.com."]
  ]},
  "legal-notice":{title:pt?"Aviso legal":"Legal notice",desc:pt?"Informações sobre a natureza do projecto, os limites dos conteúdos e a utilização responsável dos serviços Nexauren.":"Information about the nature of the project, content limitations and responsible use of Nexauren services.",sections:pt?[
   ["Natureza do projecto","A Nexauren é um projecto digital independente, criado e mantido actualmente por uma única pessoa. A informação publicada procura ser útil e correcta, mas pode ficar desactualizada à medida que aplicações, navegadores, plataformas e serviços externos mudam."],
   ["Sem aconselhamento profissional","Os conteúdos do site têm finalidade informativa e educativa. Não constituem aconselhamento jurídico, financeiro, médico, fiscal ou profissional. Para decisões importantes, consulta um profissional qualificado."],
   ["Ferramentas e resultados","As ferramentas são fornecidas para ajudar em tarefas digitais comuns. Os resultados devem ser revistos antes de serem utilizados em documentos oficiais, decisões comerciais ou outras situações importantes. Mantém sempre cópias dos ficheiros originais."],
   ["Produtos e disponibilidade","As funcionalidades, versões, compatibilidade e disponibilidade das aplicações podem mudar. As páginas de produto devem indicar, tanto quanto possível, o estado e as limitações conhecidos. Não garantimos aprovação em lojas, resultados de pesquisa, downloads, receitas ou aprovação no AdSense."],
   ["Publicidade e ligações externas","A presença de publicidade depende da aprovação e das decisões dos respectivos fornecedores. Ligações para plataformas externas são disponibilizadas por conveniência; a Nexauren não controla os seus conteúdos, políticas ou disponibilidade."],
   ["Pedidos de desenvolvimento","Os pedidos enviados através do site são consultas iniciais e não constituem, por si só, uma oferta vinculativa ou o início de um projecto. O escopo, preço, prazo, entregáveis e condições aplicáveis são apresentados por escrito antes de qualquer compromisso."],
   ["Contacto","Para comunicar um erro ou pedir esclarecimentos, escreve para nexaurenstore@gmail.com."]
  ]:[
   ["Nature of the project","Nexauren is an independent digital project currently created and maintained by one person. Published information is intended to be useful and accurate, but may become outdated as apps, browsers, platforms and external services change."],
   ["No professional advice","Site content is provided for general information and educational purposes. It is not legal, financial, medical, tax or other professional advice. Consult a qualified professional for important decisions."],
   ["Tools and results","Tools are provided to assist with common digital tasks. Review results before using them in official documents, business decisions or other important situations. Keep copies of original files."],
   ["Products and availability","Features, versions, compatibility and app availability may change. Product pages should describe known status and limitations as clearly as possible. We do not guarantee store approval, search rankings, downloads, revenue or AdSense approval."],
   ["Advertising and external links","Advertising depends on approval and decisions by the relevant providers. External links are provided for convenience; Nexauren does not control their content, policies or availability."],
   ["Development requests","Requests submitted through this site are initial enquiries and do not, by themselves, constitute a binding offer or the start of a project. Scope, price, timeline, deliverables and applicable terms are provided in writing before any commitment."],
   ["Contact","To report an error or request clarification, email nexaurenstore@gmail.com."]
  ]},
  faq:{title:pt?"Perguntas frequentes":"Frequently asked questions",desc:pt?"Respostas sobre ferramentas, aplicações, contas, privacidade e serviços de desenvolvimento da Nexauren.":"Answers about Nexauren tools, apps, accounts, privacy and custom development services.",faqs:pt?[
   ["O que é a Nexauren?","É um projecto digital que reúne ferramentas online, aplicações Android e conteúdo prático sobre tecnologia."],
   ["As ferramentas são gratuitas?","As ferramentas identificadas como gratuitas podem ser utilizadas sem pagamento. Algumas funções futuras ou serviços personalizados podem ter condições próprias, que serão apresentadas antes de qualquer compromisso."],
   ["Os meus ficheiros são enviados para um servidor?","As ferramentas compatíveis com processamento local executam o trabalho no navegador. Consulta a explicação de cada ferramenta: funcionalidades ligadas a contas ou fornecedores externos podem transmitir os dados necessários."],
   ["Como crio uma conta?","Abre a página Conta e escolhe continuar com Google ou criar uma conta com e-mail. No registo por e-mail, confirma o endereço através do link enviado antes de aceder às funções da conta."],
   ["Porque não consigo entrar com Google?","O acesso Google depende de o fornecedor estar activo no Firebase Authentication e de o domínio estar autorizado. Se o problema continuar, contacta o suporte e indica a mensagem de erro apresentada."],
   ["Como peço uma aplicação personalizada?","Visita Desenvolvimento de Aplicações, descreve a ideia, a plataforma e as funções principais e envia o pedido. A Nexauren analisa o escopo e prepara uma proposta, quando o projecto for viável."],
   ["Quando tenho de pagar por uma aplicação?","Não há pagamento automático no formulário. O preço, as etapas e as condições são definidos por escrito e aceites antes do início do trabalho."],
   ["A Nexauren garante a aprovação do AdSense ou downloads?","Não. Aprovações, posicionamento em motores de busca, tráfego e downloads dependem de terceiros e do comportamento dos utilizadores."],
   ["Como contacto a equipa?","Escreve para nexaurenstore@gmail.com ou utiliza os canais indicados na página Contacto."]
  ]:[
   ["What is Nexauren?","It is an independent digital project focused on online tools and practical technology resources."],
   ["Are the tools free?","Tools identified as free can be used without payment. Future premium features or custom services may have their own terms, which will be presented before any commitment."],
   ["Are my files uploaded to a server?","Tools that support local processing run in your browser. Review each tool's explanation: account-linked features or external providers may transmit the information they need."],
   ["How do I create an account?","Open the Account page and choose Google sign-in or create an email account. Email registrations must be verified through the link sent to the address before account features are available."],
   ["Why can't I sign in with Google?","Google sign-in depends on the provider being enabled in Firebase Authentication and the site domain being authorised. If the issue continues, contact support and include the error message."],
   ["How do I request a custom app?","Visit App Development, describe the idea, platform and main features, and send an enquiry. Nexauren reviews the scope and prepares a proposal when the project is feasible."],
   ["When do I pay for a custom app?","The form does not charge you. Price, milestones and payment terms are agreed in writing and accepted before work begins."],
   ["Does Nexauren guarantee AdSense approval or downloads?","No. Approvals, search visibility, traffic and downloads depend on third parties and user behaviour."],
   ["How can I contact the team?","Email nexaurenstore@gmail.com or use the channels listed on the Contact page."]
  ]},
  "app-development":{title:pt?"Desenvolvimento de aplicações Android e web à medida":"Custom Android and web app development",desc:pt?"Desenvolvimento de aplicações Android e web à medida: apps de gestão, educação, produtividade e ferramentas digitais. Pede uma avaliação do teu projecto.":"Custom Android and web app development for management, education, productivity and digital tools. Tell us what you need and request a project review.",sections:pt?[
   ["Desenvolvimento de aplicações à medida","A Nexauren transforma ideias em aplicações Android, aplicações web e ferramentas digitais pensadas para resolver necessidades concretas. O processo começa pela definição do problema, dos utilizadores e das funcionalidades essenciais — não por acrescentar funções desnecessárias."],
   ["Tipos de aplicações que podemos desenvolver","O serviço pode abranger aplicações de gestão, catálogos digitais, ferramentas de produtividade, sistemas de reservas e marcações, aplicações educativas, leitores e organizadores de documentos, áreas de cliente e protótipos para validar uma ideia. Cada solução é analisada de acordo com os objectivos e a viabilidade técnica."],
   ["O que pode fazer parte da entrega","Consoante o escopo acordado, o projecto pode incluir planeamento funcional, arquitectura da aplicação, design da interface, desenvolvimento Android ou web, integração de serviços, testes, correcção de erros, documentação e preparação para publicação ou entrega. Os itens incluídos são identificados na proposta."],
   ["Como funciona o desenvolvimento","1. Envia uma descrição da ideia e do problema que pretendes resolver. 2. Analisamos as funcionalidades, os utilizadores e a plataforma. 3. Recebes uma proposta com escopo, preço, prazo e entregáveis. 4. As condições são revistas e formalizadas por escrito. 5. O desenvolvimento avança por etapas, com pontos de revisão definidos. 6. O produto e os materiais acordados são entregues."],
   ["Preço, prazo e condições do projecto","Cada aplicação tem necessidades diferentes. O orçamento depende da complexidade, quantidade de ecrãs, integrações, design, testes e manutenção pretendida. A proposta define o preço, pagamentos por etapas quando aplicável, cronograma, entregáveis, revisões, suporte e propriedade do código ou dos materiais. O trabalho começa depois da aceitação da proposta e da formalização adequada do acordo."],
   ["Qualidade, comunicação e limites","A viabilidade e o prazo dependem da análise técnica e dos recursos necessários. Não aceitamos projectos destinados a fraude, vigilância ilegal, roubo de dados, malware ou violação de direitos. Durante o processo, o escopo acordado serve de referência para as decisões e revisões."]
  ]:[
   ["Custom application development","Nexauren turns ideas into Android apps, web applications and digital tools designed to solve real needs. The process starts by defining the problem, users and essential features, not by adding unnecessary complexity."],
   ["Types of apps we can build","Projects may include management apps, digital catalogues, productivity tools, booking systems, educational apps, document readers and organisers, customer portals and prototypes to validate an idea. Every solution is reviewed against its goals and technical feasibility."],
   ["What a project can include","Depending on the agreed scope, a project may include functional planning, application architecture, interface design, Android or web development, service integrations, testing, bug fixes, documentation and preparation for release or handover. The proposal lists the actual deliverables."],
   ["How the development process works","1. Send an outline of your idea and the problem to solve. 2. We review the features, users and platform. 3. You receive a proposal covering scope, price, timeline and deliverables. 4. Terms are reviewed and formalised in writing. 5. Development moves through agreed stages and review points. 6. The product and agreed materials are delivered."],
   ["Pricing, timeline and project terms","Every app has different requirements. The estimate depends on complexity, screen count, integrations, design, testing and requested maintenance. The proposal defines price, milestone payments where applicable, schedule, deliverables, revisions, support and ownership of code or other materials. Work begins after the proposal is accepted and the agreement is properly formalised."],
   ["Quality, communication and project limits","Feasibility and timing depend on technical review and the resources required. We do not accept projects intended for fraud, illegal surveillance, data theft, malware or rights violations. The agreed scope guides decisions and reviews throughout the project."]
  ],faqs:pt?[
   ["Quanto custa desenvolver uma aplicação?","O preço depende das funcionalidades, do design, das integrações, dos testes e do suporte pretendido. Depois de analisar a ideia, apresentamos uma proposta ajustada ao escopo."],
   ["Desenvolvem aplicações Android e web?","Sim. Podemos avaliar aplicações Android, plataformas web e soluções que combinem as duas, dependendo dos requisitos."],
   ["Quanto tempo demora o desenvolvimento?","O prazo é definido depois de conhecer as funcionalidades e as integrações necessárias. O cronograma é apresentado na proposta antes do início."],
   ["Posso pedir alterações durante o projecto?","Sim, de acordo com as revisões previstas na proposta. Alterações que aumentem o escopo podem exigir uma actualização do preço e do prazo."],
   ["A manutenção está incluída?","A manutenção, actualizações e suporte após a entrega são definidos separadamente na proposta, para deixar claro o que está incluído."],
   ["O formulário cria um contrato ou envia o pedido automaticamente?","Não. O formulário prepara uma mensagem no teu aplicativo de e-mail. Tens de rever e enviar a mensagem. Qualquer projecto só avança depois de uma proposta e de condições formalizadas por escrito."]
  ]:[
   ["How much does custom app development cost?","Pricing depends on features, design, integrations, testing and the support required. After reviewing your idea, we prepare a proposal based on the project scope."],
   ["Do you develop Android and web applications?","Yes. We can review Android apps, web platforms and solutions that combine both, depending on the requirements."],
   ["How long does development take?","The timeline is set after reviewing the required features and integrations. A schedule is included in the proposal before work begins."],
   ["Can I request changes during development?","Yes, within the review rounds defined in the proposal. Changes that expand the scope may require an updated price and timeline."],
   ["Is maintenance included?","Maintenance, updates and support after delivery are defined separately in the proposal so the included services are clear."],
   ["Does the form create a contract or send my request automatically?","No. The form prepares a message in your email app. You must review and send it. A project only moves forward after a proposal and written terms are agreed."]
  ]}
 };
 const page=pages[slug];
 if(!page)return null;
 const route=(prefix(lang))+"/"+slug+"/";
 const canonical=SITE+route;
 const sections=(page.sections||[]).map((s,index)=>'<section class="info-section'+(slug==="story"?" story-chapter":"")+'"><span class="chapter-number">'+String(index+1).padStart(2,"0")+'</span><h2>'+esc(s[0])+'</h2>'+s.slice(1).map(p=>'<p>'+esc(p)+'</p>').join("")+'</section>').join("");
 const faqs=(page.faqs||[]).map(q=>'<details class="faq-item"><summary>'+esc(q[0])+'</summary><p>'+esc(q[1])+'</p></details>').join("");
 const storyIntro=slug==="story"?'<div class="story-intro">'+uiText(lang,"This is not the story of a company that has already reached its destination. It is the story of one person who decided to build something real, one step at a time.","Esta não é a história de uma empresa que já chegou ao destino. É a história de uma pessoa que decidiu construir algo real, um passo de cada vez.")+'</div>':"";
 const storyArtwork=slug==="story"?'<div class="story-founder-card"><span>'+uiText(lang,"THE CREATOR","O CRIADOR")+'</span><b>NEXAUREN</b><strong>'+uiText(lang,"INDEPENDENT PROJECT","PROJECTO INDEPENDENTE")+'</strong><small>'+uiText(lang,"One person. A vision in progress.","Uma pessoa. Uma visão em construção.")+'</small><i>'+uiText(lang,"MOZAMBIQUE","MOÇAMBIQUE")+'</i></div>':'<div class="hero-symbol"><img src="/nexauren-symbol.svg" alt=""></div>';
 const faqIntro=page.faqs?'<p class="info-lead">'+(slug==="app-development"?uiText(lang,"Answers about pricing, timelines, platforms and project enquiries.","Respostas sobre orçamento, prazos, plataformas e pedidos de desenvolvimento."):uiText(lang,"Straightforward answers to common questions about using our services.","Respostas directas às dúvidas mais comuns sobre a utilização dos serviços."))+'</p>':"";
 const serviceIntro=slug==="app-development"?'<section class="service-quick-actions"><a class="primary-button" href="#project-enquiry">'+uiText(lang,"Request a project review","Pedir avaliação do projecto")+' ↘</a><a class="secondary-button" href="'+prefix(lang)+'/apps/">'+uiText(lang,"Explore Nexauren apps","Ver aplicações Nexauren")+'</a><a class="secondary-button" href="'+(prefix(lang)+"/tools/")+'">'+uiText(lang,"Explore online tools","Explorar ferramentas")+'</a></section><section class="service-value-grid"><article><b>'+uiText(lang,"Android and web","Android e web")+'</b><span>'+uiText(lang,"Custom apps and digital experiences.","Aplicações e experiências digitais à medida.")+'</span></article><article><b>'+uiText(lang,"Clear project scope","Escopo claro")+'</b><span>'+uiText(lang,"Features and deliverables defined before work begins.","Funcionalidades e entregáveis definidos antes do início.")+'</span></article><article><b>'+uiText(lang,"Written proposal","Proposta escrita")+'</b><span>'+uiText(lang,"Transparent pricing, timing and project terms.","Preço, prazo e condições apresentados com transparência.")+'</span></article></section>':"";
 const serviceForm=slug==="app-development"?'<section class="request-panel" id="project-enquiry" aria-labelledby="project-enquiry-title"><div class="request-copy"><span class="eyebrow">'+uiText(lang,"PROJECT ENQUIRY","PEDIDO DE PROJECTO")+'</span><h2 id="project-enquiry-title">'+uiText(lang,"Let us review your idea","Vamos analisar a tua ideia?")+'</h2><p>'+uiText(lang,"Describe what you want to build. Your device will open your email app with the details filled in; review the message and send it to Nexauren.","Descreve o que pretendes construir. O teu dispositivo abrirá a aplicação de e-mail com os detalhes preenchidos; revê a mensagem e envia-a para a Nexauren.")+'</p></div><form data-app-request><label><span>'+uiText(lang,"Your name","O teu nome")+'</span><input name="name" maxlength="100" autocomplete="name" required></label><label><span>'+uiText(lang,"Reply email","E-mail para resposta")+'</span><input name="email" type="email" maxlength="160" autocomplete="email" required></label><label><span>'+uiText(lang,"Preferred platform","Plataforma pretendida")+'</span><select name="platform"><option value="Android">Android</option><option value="Web">Web</option><option value="Android and Web">Android + Web</option><option value="Other">'+uiText(lang,"Other / to discuss","Outra / por definir")+'</option></select></label><label><span>'+uiText(lang,"Estimated budget (optional)","Orçamento estimado (opcional)")+'</span><input name="budget" maxlength="80" placeholder="'+uiText(lang,"e.g. to be discussed","Ex.: a combinar")+'"></label><label class="request-wide"><span>'+uiText(lang,"What should the app do?","O que a aplicação deve fazer?")+'</span><textarea name="details" rows="5" maxlength="4000" required placeholder="'+uiText(lang,"Describe the problem, main features and who will use the app.","Indica o problema, as principais funcionalidades e quem vai utilizar a aplicação.")+'"></textarea></label><label class="request-consent request-wide"><input name="acknowledge" type="checkbox" required><span>'+uiText(lang,"I understand this is an initial enquiry and that the final scope, price and terms will be set out in writing.","Confirmo que este é um pedido inicial de informação e que o escopo, o preço e as condições finais serão definidos por escrito.")+'</span></label><button class="primary-button request-submit" type="submit">'+uiText(lang,"Prepare email enquiry","Preparar pedido por e-mail")+' ↗</button></form><p class="request-footnote">'+uiText(lang,"Prefer to email directly? ","Preferes escrever directamente? ")+'<a href="mailto:nexaurenstore@gmail.com">nexaurenstore@gmail.com</a></p></section>':"";
 const serviceShare=slug==="app-development"?'<section class="service-share"><div><b>'+uiText(lang,"Know someone who needs an app?","Conheces alguém que precisa de uma aplicação?")+'</b><span>'+uiText(lang,"Share this page with them.","Partilha esta página com essa pessoa.")+'</span></div><div class="service-share-actions"><a href="https://wa.me/?text='+encodeURIComponent(uiText(lang,"Custom Android and web app development by Nexauren: ","Desenvolvimento de aplicações Android e web pela Nexauren: ")+canonical)+'" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a><a href="https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(canonical)+'" target="_blank" rel="noopener noreferrer">Facebook ↗</a><button type="button" data-share-copy>'+uiText(lang,"Copy link","Copiar ligação")+'</button></div></section>':"";
 let html=head(page.title+" | Nexauren",page.desc,canonical,lang)+'<body>'+header(lang,"")+'<main id="main" class="page-main info-page" data-info-page="'+slug+'"><nav class="breadcrumbs"><a href="'+homePath(lang)+'">'+uiText(lang,"Home","Início")+'</a><span>›</span><span>'+esc(page.title)+'</span></nav><section class="page-hero"><div><span class="eyebrow">NEXAUREN / '+esc(slug.replace(/-/g," ").toUpperCase())+'</span><h1>'+esc(page.title)+'</h1><p>'+esc(page.desc)+'</p></div>'+storyArtwork+'</section>'+serviceIntro+'<article class="prose-card info-content"><p class="info-updated">'+uiText(lang,"Last updated: 1 December 2026","Última actualização: 1 de Dezembro de 2026")+'</p>'+storyIntro+faqIntro+sections+(page.faqs?'<div class="faq-list"><h2 class="faq-heading">'+(slug==="app-development"?uiText(lang,"Custom app development FAQs","Perguntas frequentes sobre desenvolvimento de aplicações"):uiText(lang,"Frequently asked questions","Perguntas frequentes"))+'</h2>'+faqs+'</div>':"")+'</article>'+serviceForm+serviceShare+'</main>'+footer(lang);
 if(slug==="app-development"){
  const script='<script>(function(){const form=document.querySelector("[data-app-request]");if(!form)return;form.addEventListener("submit",function(event){event.preventDefault();if(!form.reportValidity())return;const data=new FormData(form);const lines=['+JSON.stringifyuiText(lang,"Name: ","Nome: ")+'+data.get("name"),'+JSON.stringifyuiText(lang,"Reply email: ","E-mail para resposta: ")+'+data.get("email"),'+JSON.stringifyuiText(lang,"App type: ","Tipo de aplicação: ")+'+data.get("platform"),'+JSON.stringifyuiText(lang,"Estimated budget: ","Orçamento aproximado: ")+'+(data.get("budget")||'+JSON.stringifyuiText(lang,"Not specified","Não indicado")+'),'+JSON.stringifyuiText(lang,"Project details:","Detalhes do projecto:")+',data.get("details"),"",'+JSON.stringifyuiText(lang,"Enquiry submitted through the Nexauren project form.","Pedido enviado através do formulário de consulta da Nexauren.")+'];const subject=encodeURIComponent('+JSON.stringifyuiText(lang,"Nexauren app development enquiry","Pedido de desenvolvimento de aplicação Nexauren")+');const body=encodeURIComponent(lines.join(String.fromCharCode(10)));const mailto="mailto:nexaurenstore@gmail.com?subject="+subject+"&body="+body;window.location.assign(mailto);});})();</script>';
  const schema={"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":canonical+"#webpage","url":canonical,"name":page.title,"description":page.desc,"inLanguage":pt?"pt-PT":"en"},{"@type":"Service","@id":canonical+"#service","name":pt?"Desenvolvimento de aplicações Android e web":"Custom Android and web app development","serviceType":pt?["Desenvolvimento de aplicações Android","Desenvolvimento de aplicações web","Software personalizado"]:["Android app development","Web application development","Custom software"],"description":page.desc,"provider":{"@type":"Organization","name":"Nexauren","url":SITE},"areaServed":{"@type":"Country","name":"Mozambique"},"availableChannel":{"@type":"ServiceChannel","serviceUrl":canonical,"availableLanguage":pt?["Portuguese","English"]:["English","Portuguese"]}},{"@type":"BreadcrumbList","@id":canonical+"#breadcrumb","itemListElement":[{"@type":"ListItem","position":1,"name":pt?"Início":"Home","item":SITE+homePath(lang)},{"@type":"ListItem","position":2,"name":page.title,"item":canonical}]},{"@type":"FAQPage","mainEntity":(page.faqs||[]).map(q=>({"@type":"Question","name":q[0],"acceptedAnswer":{"@type":"Answer","text":q[1]}}))}]};
  const schemaScript='<script type="application/ld+json">'+JSON.stringify(schema).replace(/</g,"\\u003c")+'</script>';
  const shareScript='<script>document.querySelector("[data-share-copy]")?.addEventListener("click",async function(){const button=this;const done='+(pt?'"Ligação copiada"':'"Link copied"')+';try{await navigator.clipboard.writeText(window.location.href);button.textContent=done;}catch(error){const field=document.createElement("textarea");field.value=window.location.href;document.body.appendChild(field);field.select();const copied=document.execCommand("copy");field.remove();button.textContent=copied?done:'+(pt?'"Não foi possível copiar"':'"Could not copy"')+';}});</script>';
  html=html.replace("</head>",schemaScript+"</head>");
  html=html.replace("</body>",script+shareScript+"</body>");
 }
 return html;
}
function accountPage(lang){
 const pt=lang==="pt",route=(prefix(lang))+"/account/";
 const title=pt?"Nexauren ID | Conta pessoal":"Nexauren ID | Personal account";
 const desc=pt?"Inicia sessão para guardar favoritos e sincronizar a actividade entre dispositivos.":"Sign in to save favourites and synchronise activity across devices.";
 return head(title,desc,SITE+route,lang)+'<body>'+header(lang,"")+'<main id="main" class="page-main account-page"><section class="page-hero"><div><span class="eyebrow">NEXAUREN ID / PERSONAL SPACE</span><h1>'+uiText(lang,"Your space.<br>Everything in order.","O teu espaço.<br>Tudo organizado.")+'</h1><p>'+uiText(lang,"Sign in to save favourites and keep your recent activity available across your devices.","Inicia sessão para guardar favoritos e consultar a tua actividade nos teus dispositivos.")+'</p></div><div class="hero-symbol"><img src="/nexauren-symbol.svg" alt=""></div></section><div id="account-root"><div class="loading-card"><span class="spinner"></span><b>'+uiText(lang,"Preparing your account…","A preparar a tua conta…")+'</b><p>'+uiText(lang,"Connecting securely to Firebase Authentication.","A ligar ao Firebase Authentication.")+'</p></div></div></main>'+footer(lang);
}
  const lang=supportedLanguages.includes(language)?language:"en";
  let normalized=String(pathname||"/");
  while(normalized.length>1&&normalized.endsWith("/"))normalized=normalized.slice(0,-1);
  const routePrefix=prefix(lang);
  const localPath=routePrefix&&normalized===routePrefix?"/":routePrefix&&normalized.startsWith(routePrefix+"/")
    ? normalized.slice(routePrefix.length)||"/"
    : normalized;
  if(localPath==="/"&&lang!=="en"&&lang!=="pt")return directory(lang);
  if(localPath==="/tools")return directory(lang);
  if(localPath==="/account")return accountPage(lang);
  const infoSlug=localPath.slice(1);
  if(["about","contact","privacy","terms","cookies","faq","story","legal-notice"].includes(infoSlug)&&localPath==="/"+infoSlug)return infoPage(infoSlug,lang);
  if(localPath.startsWith("/tools/")){
    const category=cats.find(item=>localPath==="/tools/"+item.id);
    if(category)return categoryPage(category,lang);
    const tool=tools.find(item=>item.path===localPath);
    if(!tool)return null;
    const authoredPages=new Set();
    if(authoredPages.has(tool.id))return null;
    return toolPage(tool,lang);
  }
  return null;
}

function translateLocalizedHtml(html,lang,dictionaries){
 if(!html||lang==="en"||lang==="pt")return html;
 const dict=dictionaries?.[lang]||{};
 const translate=value=>{
  const trimmed=value.trim();
  if(!trimmed)return value;
  const translated=dict[trimmed];
  const sourceKey=translated?trimmed:Object.keys(dict).filter(key=>key.trim()&&trimmed.startsWith(key.trim()+" ")).sort((a,b)=>b.trim().length-a.trim().length)[0];
  if(!sourceKey)return value;
  const result=dict[sourceKey]||dict[trimmed];
  const remainder=trimmed.slice(sourceKey.trim().length);
  const start=value.indexOf(trimmed);
  return value.slice(0,start)+result+remainder+value.slice(start+trimmed.length);
 };
 html=html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(match,json)=>{
  try{
   const value=JSON.parse(json);
   const walk=item=>{
    if(typeof item==="string")return translate(item);
    if(Array.isArray(item))return item.map(walk);
    if(item&&typeof item==="object")return Object.fromEntries(Object.entries(item).map(([key,val])=>[key,walk(val)]));
    return item;
   };
   return '<script type="application/ld+json">'+JSON.stringify(walk(value)).replace(/</g,"\\u003c")+'</script>';
  }catch{return match;}
 });
 html=html.replace(/>([^<>]+)</g,(match,text)=>">"+translate(text)+"<");
 html=html.replace(/\b(aria-label|placeholder|title|alt|value)="([^"]*)"/g,(match,attr,value)=>attr+'="'+translate(value)+'"');
 return html;
}
export function renderSitePage(pathname,language,activeCatalog,translations){
 const html=renderSitePageBase(pathname,language,activeCatalog,translations);
 return translateLocalizedHtml(html,language,translations);
}
