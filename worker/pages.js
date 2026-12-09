import { SEO_MAP } from "./seo-map.js";

export function renderSitePage(pathname,language,activeCatalog,translations){
  const SITE="https://tools.nexaurenstory.com";
  const esc=(v="")=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const en=translations;
  const english=v=>en[v]||v;
  const prefix=lang=>lang==="pt"?"/pt":"";
  const active=activeCatalog;
  const cats=active.categories,tools=active.tools;
function seoFor(canonical,title,description,lang){
  const pt=lang==="pt",locale=pt?"pt":"en";
  let path=new URL(canonical).pathname;
  if(path.startsWith("/pt/"))path=path.slice(3);
  while(path.length>1&&path.endsWith("/"))path=path.slice(0,-1);
  const parts=path.split("/").filter(Boolean);
  if(parts[0]==="tools"){
    if(parts.length===1)return pt
      ? {title:"Ferramentas online grátis para PDF, imagens, QR Codes e mais | Nexauren",description:"Explora 83 ferramentas online grátis para comprimir e organizar PDFs, editar imagens, criar QR Codes, contar e transformar texto e trabalhar com áudio. Utiliza-as no navegador, sem instalar software."}
      : {title:"Free Online Tools for PDF, Images, QR Codes & More | Nexauren",description:"Explore 83 free online tools to compress and organise PDFs, edit images, create QR codes, count and transform text, and work with audio. Use them in your browser without installing software."};
    if(parts.length===2){
      const categorySeo=SEO_MAP.categories[parts[1]]?.[locale];
      if(categorySeo)return {title:categorySeo.title,description:categorySeo.description};
      const tool=tools.find(item=>item.path.split("/").pop()===parts[1]);
      const toolSeo=tool?SEO_MAP.tools[tool.id]?.[locale]:null;
      if(toolSeo)return {title:toolSeo.title,description:toolSeo.description};
    }
  }
  if(parts[0]==="account")return {title:pt?"Conta Nexauren | Iniciar sessão":"Nexauren Account | Sign In",description:pt?"Inicia sessão para guardar ferramentas favoritas e consultar a tua actividade.":"Sign in to save favourite tools and review your recent activity.",noIndex:true};
  const translatedTitle=english(title),translatedDescription=english(description);
  return {title:translatedTitle,description:translatedDescription};
}
function head(title,desc,canonical,lang,altEn,altPt){
  const locale=lang==="pt"?"pt-PT":"en";
  const ogLocale=lang==="pt"?"pt_PT":"en_US";
  const seo=seoFor(canonical,title,desc,lang);
  const robots=seo.noIndex?"noindex,nofollow":"index,follow,max-image-preview:large";
  const schema=JSON.stringify({"@context":"https://schema.org","@type":"WebPage","name":seo.title,"description":seo.description,"url":canonical,"inLanguage":locale,"isPartOf":{"@type":"WebSite","name":"Nexauren","url":SITE+"/"}});
  return '<!doctype html><html lang="'+locale+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#060A1C"><meta name="description" content="'+esc(seo.description)+'"><meta name="robots" content="'+robots+'"><meta name="author" content="Nexauren"><link rel="canonical" href="'+canonical+'"><link rel="alternate" hreflang="en" href="'+(altEn||canonical)+'"><link rel="alternate" hreflang="pt-PT" href="'+(altPt||canonical)+'"><link rel="alternate" hreflang="x-default" href="'+(altEn||canonical)+'"><link rel="icon" href="/nexauren-symbol.svg" type="image/svg+xml"><link rel="stylesheet" href="/site-static.css"><link rel="stylesheet" href="/site-enhancements.css"><meta property="og:type" content="website"><meta property="og:site_name" content="Nexauren"><meta property="og:locale" content="'+ogLocale+'"><meta property="og:title" content="'+esc(seo.title)+'"><meta property="og:description" content="'+esc(seo.description)+'"><meta property="og:url" content="'+canonical+'"><meta property="og:image" content="'+SITE+'/og-cover.svg"><meta property="og:image:alt" content="'+esc(lang==="pt"?"Pré-visualização da página: "+seo.title:"Page preview: "+seo.title)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image:alt" content="'+esc(lang==="pt"?"Pré-visualização da página: "+seo.title:"Page preview: "+seo.title)+'"><meta name="twitter:title" content="'+esc(seo.title)+'"><meta name="twitter:description" content="'+esc(seo.description)+'"><meta name="twitter:image" content="'+SITE+'/og-cover.svg"><title>'+esc(seo.title)+'</title><script type="application/ld+json">'+schema.replace(/</g,"\\u003c")+'</script><script src="/analytics-consent.js" defer></script><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2381605116846917" crossorigin="anonymous"></script></head>';
}
function header(lang,current,alternate){
 const pt=lang==="pt",p=prefix(lang);
 const L=pt?{home:"Início",tools:"Ferramentas",about:"Sobre",contact:"Contacto",discover:"Discover",news:"Blog",other:"EN",otherHref:"/",otherLang:"en"}:{home:"Home",tools:"Tools",about:"About",contact:"Contact",discover:"Discover",news:"News",other:"PT",otherHref:"/pt/",otherLang:"pt-PT"};
 const home=p+"/",toolsHref=pt?"/pt/tools/":"/tools/";
 return '<a class="skip-link" href="#main">'+(pt?"Saltar para o conteúdo":"Skip to content")+'</a><div class="site-shell"><header class="site-header"><a class="brand" href="'+home+'"><img src="/nexauren-symbol.svg" alt=""><span>Nexauren</span></a><nav class="desktop-nav"><a href="'+home+'" '+(current==="home"?'aria-current="page"':"")+'>'+L.home+'</a><a href="'+toolsHref+'" '+(current==="tools"?'aria-current="page"':"")+'>'+L.tools+'</a><a href="https://discover.nexaurenstory.com/" rel="noopener">'+L.discover+'</a><a href="https://www.nexaurenstory.com/" rel="noopener">'+L.news+'</a><a href="'+(pt?"/pt/about/":"/about/")+'">'+L.about+'</a><a href="'+(pt?"/pt/contact/":"/contact/")+'">'+L.contact+'</a></nav><div class="header-actions"><a class="language-link" href="'+(alternate||L.otherHref)+'" hreflang="'+L.otherLang+'">'+L.other+'</a><button class="menu-toggle" data-menu-toggle type="button" aria-expanded="false" aria-label="'+(pt?"Abrir menu":"Open menu")+'"><span></span><span></span><span></span></button></div></header><nav class="mobile-nav" data-mobile-menu><a href="'+home+'">'+L.home+'</a><a href="'+toolsHref+'">'+L.tools+'</a><a href="https://discover.nexaurenstory.com/" rel="noopener">'+L.discover+'</a><a href="https://www.nexaurenstory.com/" rel="noopener">'+L.news+'</a><a href="'+(pt?"/pt/about/":"/about/")+'">'+L.about+'</a><a href="'+(pt?"/pt/contact/":"/contact/")+'">'+L.contact+'</a><a href="'+(alternate||L.otherHref)+'" hreflang="'+L.otherLang+'">'+L.other+'</a></nav>';
}
function footer(lang){
 const pt=lang==="pt";
 return '<footer class="site-footer"><div class="footer-brand"><img src="/nexauren-symbol.svg" alt=""><div><b>Nexauren</b><span>'+(pt?"Ferramentas digitais úteis, sem complicar.":"Useful digital tools, without the clutter.")+'</span></div></div><nav><a href="'+(pt?"/pt/tools/":"/tools/")+'">'+(pt?"Ferramentas":"Tools")+'</a><a href="https://discover.nexaurenstory.com/" rel="noopener">Discover</a><a href="https://www.nexaurenstory.com/" rel="noopener">'+(pt?"Blog":"News")+'</a><a href="'+(pt?"/pt/about/":"/about/")+'">'+(pt?"Sobre":"About")+'</a><a href="'+(pt?"/pt/contact/":"/contact/")+'">'+(pt?"Contacto":"Contact")+'</a><a href="'+(pt?"/pt/faq/":"/faq/")+'">FAQ</a><a href="'+(pt?"/pt/privacy/":"/privacy/")+'">'+(pt?"Privacidade":"Privacy")+'</a><a href="'+(pt?"/pt/terms/":"/terms/")+'">'+(pt?"Termos":"Terms")+'</a></nav><small>© 2026 Nexauren. '+(pt?"Todos os direitos reservados.":"All rights reserved.")+'</small></footer></div><script src="/site-static.js" defer></script><script type="module" src="/account.js"></script></body></html>';
}
function catName(cat,lang){return lang==="pt"?cat.name:english(cat.name);}
function toolName(tool,lang){return lang==="pt"?tool.name:english(tool.name);}
function toolDesc(tool,lang){return lang==="pt"?tool.description:english(tool.description);}
function toolCard(tool,lang){
 const cat=cats.find(c=>c.id===tool.category);
 const enSeo=SEO_MAP.tools[tool.id]?.en,ptSeo=SEO_MAP.tools[tool.id]?.pt;
 const seo=lang==="pt"?ptSeo:enSeo;
 const keywords=[enSeo?.primary,...(enSeo?.secondary||[]),ptSeo?.primary,...(ptSeo?.secondary||[])].filter(Boolean);
 const search=[tool.name,tool.description,english(tool.name),english(tool.description),cat?cat.name:"",cat?english(cat.name):"",...keywords].join(" ");
 const priority=Number(tool.priority)||0;
 return '<a class="tool-card'+(priority?' is-priority':'')+'" data-directory-tool data-category="'+tool.category+'" data-search-values="'+esc(search)+'" href="'+prefix(lang)+tool.path+'/"><span class="tool-card-icon">'+esc(tool.icon||"✦")+'</span><span class="tool-card-category">'+esc(catName(cat,lang))+'</span>'+(priority?'<span class="tool-card-rank">TOP '+String(priority).padStart(2,"0")+'</span>':'')+'<h3>'+esc(seo?.h1||toolName(tool,lang))+'</h3><p>'+esc(toolDesc(tool,lang))+'</p><b>'+(lang==="pt"?"Abrir ferramenta":"Open tool")+' ↗</b></a>';
}
function directory(lang){
 const pt=lang==="pt",title=pt?"Ferramentas online | Nexauren":"Free online tools | Nexauren",desc=pt?"Ferramentas online avançadas para imagens, PDF, QR Codes, texto, áudio, conversão e produtividade.":"Advanced online tools for images, PDFs, QR codes, text, audio, conversion and everyday productivity.";
 const route=pt?"/pt/tools/":"/tools/",altEn=SITE+"/tools/",altPt=SITE+"/pt/tools/";
 const labels=pt?{eyebrow:"NEXAUREN TOOLS / ESPAÇO DE TRABALHO",h1:"83 ferramentas online grátis para PDF, imagens, texto e mais",intro:"Encontra ferramentas grátis para comprimir PDF, redimensionar imagens, criar QR Codes, contar palavras e editar áudio. Pesquisa pela tarefa que precisas e utiliza as ferramentas diretamente no navegador.",placeholder:"O que precisas de fazer?",quick:"COMEÇA POR AQUI",all:"Todas",results:"Catálogo completo",empty:"Não encontrámos ferramentas para esta pesquisa.",clear:"Limpar pesquisa",featured:"10 ferramentas essenciais",featuredSub:"As ferramentas principais do ecossistema Nexauren."}:{eyebrow:"NEXAUREN TOOLS / WORKSPACE",h1:"83 free online tools for PDF, images, text and more",intro:"Find free tools to compress PDFs, resize images, create QR codes, count words and edit audio. Search for the task you need and use practical tools directly in your browser.",placeholder:"What do you need to do?",quick:"START HERE",all:"All tools",results:"Complete catalogue",empty:"No tools matched your search.",clear:"Clear search",featured:"10 essential tools",featuredSub:"The core utilities in the Nexauren ecosystem."};
 const filters=[{id:"all",name:labels.all}].concat(cats.map(c=>({id:c.id,name:catName(c,lang)}))).map(c=>'<button type="button" class="filter-chip'+(c.id==="all"?" is-active":"")+'" data-directory-filter="'+c.id+'" aria-pressed="'+(c.id==="all")+'">'+esc(c.name)+'</button>').join("");
 const priorityTools=tools.filter(tool=>Number(tool.priority)>0).sort((a,b)=>Number(a.priority)-Number(b.priority)).slice(0,10);
 const featuredCards=priorityTools.map((tool,index)=>{
  const cat=cats.find(item=>item.id===tool.category);
  const seo=SEO_MAP.tools[tool.id]?.[pt?"pt":"en"];
  return '<a class="tool-highlight-card" href="'+prefix(lang)+tool.path+'/"><span class="tool-highlight-rank">'+String(index+1).padStart(2,"0")+'</span><span class="tool-highlight-icon">'+esc(tool.icon||"✦")+'</span><span class="tool-highlight-copy"><small>'+esc(catName(cat,lang))+'</small><strong>'+esc(seo?.h1||toolName(tool,lang))+'</strong><span>'+esc(toolDesc(tool,lang))+'</span><em>'+(pt?"Abrir ferramenta":"Open tool")+' ↗</em></span></a>';
 }).join("");
 return head(title,desc,SITE+route,lang,altEn,altPt)+'<body>'+header(lang,"tools",pt?"/tools/":"/pt/tools/")+'<main id="main" class="page-main"><section class="page-hero"><div><span class="eyebrow">'+labels.eyebrow+'</span><h1>'+labels.h1+'</h1><p>'+labels.intro+'</p><div class="page-hero-trust"><span>✓ '+(pt?"Processamento no navegador":"Browser processing")+'</span><span>✓ '+(pt?"Sem instalação":"No installation")+'</span><span>✓ '+tools.length+' '+(pt?"ferramentas":"tools")+'</span></div></div><div class="hero-symbol"><img src="/nexauren-symbol.svg" alt=""></div></section><section class="tool-highlights"><div class="tool-highlights-heading"><div><span class="eyebrow">NEXAUREN / TOP 10</span><h2>'+labels.featured+'</h2><p>'+labels.featuredSub+'</p></div><span class="tool-highlights-count">01 — 10</span></div><div class="tool-highlights-grid">'+featuredCards+'</div></section><section class="directory-controls"><label class="search-field"><span>⌕</span><input data-directory-search type="search" placeholder="'+labels.placeholder+'" aria-label="'+labels.placeholder+'"><button type="button" data-directory-clear hidden>×</button></label><div class="quick-search"><b>'+labels.quick+'</b><button type="button" data-directory-suggestion="pdf">PDF</button><button type="button" data-directory-suggestion="'+(pt?"imagem":"image")+'">'+(pt?"Imagem":"Image")+'</button><button type="button" data-directory-suggestion="qr code">QR Code</button><button type="button" data-directory-suggestion="'+(pt?"texto":"text")+'">'+(pt?"Texto":"Text")+'</button></div><div class="filter-row" role="group">'+filters+'</div></section><div class="directory-heading"><div><span class="eyebrow">'+labels.results+'</span><h2>'+tools.length+' '+(pt?"ferramentas":"tools")+'</h2></div><span class="result-count" data-directory-count></span></div><div class="tool-grid" data-directory-grid>'+tools.map(t=>toolCard(t,lang)).join("")+'</div><section class="empty-state" data-directory-empty hidden><b>'+labels.empty+'</b><button type="button" data-directory-reset>'+labels.clear+'</button></section></main>'+footer(lang);
}
function categoryPage(cat,lang){
 const pt=lang==="pt",locale=pt?"pt":"en",seo=SEO_MAP.categories[cat.id]?.[locale];
 const name=catName(cat,lang),desc=pt?cat.description:english(cat.description),subset=tools.filter(t=>t.category===cat.id),route=(pt?"/pt/tools/":"/tools/")+cat.id+"/";
 const h1=seo?.h1||name,intro=seo?.intro||desc;
 const introHeading=pt?"Ferramentas para tarefas específicas":"Tools for specific tasks";
 const related=subset.slice(0,6).map(tool=>'<li><a href="'+prefix(lang)+tool.path+'/">'+esc(toolName(tool,lang))+'</a></li>').join("");
 const content='<section class="category-seo-content"><div><span class="eyebrow">'+(pt?"ENCONTRA A FERRAMENTA CERTA":"FIND THE RIGHT TOOL")+'</span><h2>'+introHeading+'</h2><p>'+esc(intro)+'</p><ul>'+related+'</ul></div></section>';
 return head(h1+" | Nexauren",seo?.description||desc,SITE+route,lang,SITE+"/tools/"+cat.id+"/",SITE+"/pt/tools/"+cat.id+"/")+'<body>'+header(lang,"tools",pt?"/tools/"+cat.id+"/":"/pt/tools/"+cat.id+"/")+'<main id="main" class="page-main"><nav class="breadcrumbs"><a href="'+prefix(lang)+'/">'+(pt?"Início":"Home")+'</a><span>›</span><a href="'+(pt?"/pt/tools/":"/tools/")+'">'+(pt?"Ferramentas":"Tools")+'</a><span>›</span><span>'+esc(name)+'</span></nav><section class="page-hero compact"><div><span class="eyebrow">'+(pt?"CATEGORIA":"CATEGORY")+' / '+String(cats.indexOf(cat)+1).padStart(2,"0")+'</span><h1>'+esc(h1)+'</h1><p>'+esc(desc)+'</p></div><div class="hero-symbol category-mark">'+esc(cat.icon||"✦")+'</div></section>'+content+'<div class="directory-heading"><div><span class="eyebrow">'+(pt?"FERRAMENTAS DESTA CATEGORIA":"TOOLS IN THIS CATEGORY")+'</span><h2>'+subset.length+' '+(pt?"opções disponíveis":"available tools")+'</h2></div></div><div class="tool-grid">'+subset.map(t=>toolCard(t,lang)).join("")+'</div></main>'+footer(lang);
}
function kindOf(t){if(["image","pdf","audio"].includes(t.category))return t.category;if(t.category==="calculators")return "calculators";if(t.category==="colors")return "colors";if(t.category==="dates"||t.id==="timestamp-converter")return "dates";return "text";}
function paramHtml(id,lang){
 const pt=lang==="pt";
 const field=(key,label,type="text",attrs="",value="")=>'<label class="field-label"><span>'+esc(label)+'</span><input data-param="'+key+'" type="'+type+'" '+attrs+(value!==""?' value="'+esc(value)+'"':"")+'></label>';
 const select=(key,label,options,selected)=>'<label class="field-label"><span>'+esc(label)+'</span><select data-param="'+key+'">'+options.map(([value,text])=>'<option value="'+esc(value)+'"'+(value===selected?' selected':"")+'>'+esc(text)+'</option>').join("")+'</select></label>';
 const checkbox=(key,label)=>'<label class="field-label option-check"><span><input data-param="'+key+'" type="checkbox"> '+esc(label)+'</span></label>';
 let out='<div class="parameter-grid">';
 if(id==="image-compressor"){
  out+=field("a",pt?"Qualidade (40–100)":"Quality (40–100)","number",'min="40" max="100" step="5"',"80");
  out+=field("b",pt?"Largura máxima (px)":"Maximum width (px)","number",'min="1" max="12000" step="1"',"1920");
  out+=field("c",pt?"Altura máxima (px)":"Maximum height (px)","number",'min="1" max="12000" step="1"',"1920");
  return out+'</div>';
 }
 if(id==="image-cropper"){
  out+=select("c",pt?"Proporção de recorte":"Crop aspect ratio",[["custom",pt?"Personalizada":"Custom"],["1:1","1:1"],["4:5","4:5"],["16:9","16:9"],["3:2","3:2"]],"custom");
  out+=field("a",pt?"Largura personalizada (px)":"Custom width (px)","number",'min="1" step="1"',"");
  out+=field("b",pt?"Altura personalizada (px)":"Custom height (px)","number",'min="1" step="1',"");
  return out+'</div>';
 }
 if(id==="image-watermark"){
  out+=field("a",pt?"Texto da marca de água":"Watermark text","text",'maxlength="120"',"Nexauren");
  out+=select("b",pt?"Posição":"Position",[
   ["top-left",pt?"Superior esquerda":"Top left"],["top-center",pt?"Superior centro":"Top centre"],["top-right",pt?"Superior direita":"Top right"],
   ["middle-left",pt?"Meio esquerda":"Middle left"],["center",pt?"Centro":"Centre"],["middle-right",pt?"Meio direita":"Middle right"],
   ["bottom-left",pt?"Inferior esquerda":"Bottom left"],["bottom-center",pt?"Inferior centro":"Bottom centre"],["bottom-right",pt?"Inferior direita":"Bottom right"]
  ],"bottom-right");
  out+=field("c",pt?"Cor":"Colour","color",'',"#FFFFFF");
  out+=field("d",pt?"Opacidade (%)":"Opacity (%)","number",'min="5" max="100" step="5"',"82");
  out+=field("e",pt?"Tamanho do texto (%)":"Text size (%)","number",'min="2" max="15" step="1"',"5");
  return out+'</div>';
 }
 if(id==="pdf-splitter"){
  out+=field("a",pt?"Intervalos (ex.: 1-3,5)":"Page ranges (e.g. 1-3,5)");
  out+=select("b",pt?"Atalho de páginas":"Page shortcut",[
   ["custom",pt?"Intervalos personalizados":"Custom ranges"],
   ["all",pt?"Todas as páginas":"All pages"],
   ["even",pt?"Páginas pares":"Even pages"],
   ["odd",pt?"Páginas ímpares":"Odd pages"],
   ["first",pt?"Primeira página":"First page"],
   ["last",pt?"Última página":"Last page"]
  ],"custom");
  return out+'</div>';
 }
 if(id==="pdf-rotator"){
  out+=select("a",pt?"Ângulo de rotação":"Rotation angle",[
   ["90",pt?"90° à direita":"90° clockwise"],["180","180°"],["270",pt?"90° à esquerda":"90° counter-clockwise"]
  ],"90");
  out+=field("b",pt?"Páginas (vazio = todas)":"Pages (blank = all)","text",'placeholder="1-3,5"',"");
  return out+'</div>';
 }
 if(id==="pdf-info"){
  out+='<label class="field-label"><span>'+(pt?"Formato do relatório":"Report format")+'</span><select data-report-format><option value="json">JSON</option><option value="csv">CSV</option></select></label>';
  return out+'</div>';
 }
 if(id==="text-case-converter"){
  out+=select("a",pt?"Formato de saída":"Output format",[
   ["camelCase","camelCase"],["PascalCase","PascalCase"],["snake_case","snake_case"],
   ["kebab-case","kebab-case"],["CONSTANT_CASE","CONSTANT_CASE"],["dot.case","dot.case"],["sentence","sentence"]
  ],"camelCase");
  return out+'</div>';
 }
 if(id==="text-find-replace"){
  out+=field("a",pt?"Texto a localizar":"Text to find");
  out+=field("b",pt?"Substituir por":"Replace with");
  out+=checkbox("c",pt?"Distinguir maiúsculas e minúsculas":"Match case");
  out+=checkbox("d",pt?"Apenas palavras completas":"Whole words only");
  out+=checkbox("e",pt?"Substituir apenas a primeira ocorrência":"Replace first match only");
  return out+'</div>';
 }
 if(id==="unit-converter"){
  out+=field("a",pt?"Valor":"Value","number",'step="any" required',"1");
  out+=select("b",pt?"Converter de / para":"Convert from / to",[
   ["km-mi","Kilometres → Miles"],["mi-km","Miles → Kilometres"],["kg-lb","Kilograms → Pounds"],["lb-kg","Pounds → Kilograms"],
   ["m-ft","Metres → Feet"],["ft-m","Feet → Metres"],["c-f","°C → °F"],["f-c","°F → °C"],["c-k","°C → Kelvin"]
  ],"km-mi");
  return out+'</div>';
 }
 if(id==="contrast-checker"){
  out+=field("a",pt?"Primeira cor":"First colour","color",'',"#101B35");
  out+=field("b",pt?"Segunda cor":"Second colour","color",'',"#FFFFFF");
  return out+'</div>';
 }
 if(id==="rgb-to-hex"){
  out+=field("a",pt?"Canal vermelho (0–255)":"Red channel (0–255)","number",'min="0" max="255" step="1" required',"0");
  out+=field("b",pt?"Canal verde (0–255)":"Green channel (0–255)","number",'min="0" max="255" step="1" required',"0");
  out+=field("c",pt?"Canal azul (0–255)":"Blue channel (0–255)","number",'min="0" max="255" step="1" required',"0");
  return out+'</div>';
 }
 const A={
  "pdf-split":pt?"Intervalos de páginas (ex.: 1-3,5)":"Page ranges (e.g. 1-3,5)",
  "pdf-remove-pages":pt?"Páginas a remover":"Pages to remove",
  "pdf-reorder-pages":pt?"Nova ordem (ex.: 3,1,2)":"New order (e.g. 3,1,2)",
  "pdf-duplicate-page":pt?"Número da página":"Page number",
  "image-rotate":pt?"Ângulo em graus":"Angle in degrees",
  "image-resizer":pt?"Largura máxima (px)":"Maximum width (px)",
  "audio-cutter":pt?"Início em segundos":"Start in seconds",
  "audio-volume":pt?"Ganho em dB":"Gain in dB",
  "audio-speed":pt?"Velocidade (0,5–2)":"Speed (0.5–2)",
  "password-generator":pt?"Comprimento":"Length",
  "random-number-generator":pt?"Valor mínimo":"Minimum value",
  "percentage-calculator":pt?"Valor":"Value",
  "date-difference":pt?"Primeira data":"First date",
  "lorem-generator":pt?"Número de palavras":"Word count",
  "regex-tester":pt?"Expressão regular":"Regular expression",
  "weekday-finder":pt?"Data":"Date",
  "days-in-month":pt?"Data do mês":"Date in month",
  "iso-week":pt?"Data":"Date",
  "timestamp-converter":pt?"Timestamp Unix (segundos ou milissegundos)":"Unix timestamp (seconds or milliseconds)"
 };
 const B={
  "pdf-split":pt?"Intervalos adicionais (opcional)":"Additional ranges (optional)",
  "pdf-remove-pages":pt?"":"", "pdf-reorder-pages":"",
  "image-resizer":pt?"Altura máxima (px)":"Maximum height (px)",
  "audio-cutter":pt?"Fim em segundos (0 = fim)":"End in seconds (0 = end)",
  "random-number-generator":pt?"Valor máximo":"Maximum value",
  "percentage-calculator":pt?"Percentagem (%)":"Percentage (%)",
  "date-difference":pt?"Segunda data":"Second date"
 };
 const needA=Object.hasOwn(A,id);
 const needB=["image-resizer","audio-cutter","random-number-generator","percentage-calculator","date-difference"].includes(id);
 const needC=["random-number-generator","image-resizer"].includes(id);
 if(id==="pdf-compressor"){
  out+=field("a",pt?"Qualidade JPEG (40–90)":"JPEG quality (40–90)","number",'min="40" max="90" step="5"',"65");
  out+=field("b",pt?"Resolução (0,8–2×)":"Resolution (0.8–2×)","number",'min="0.8" max="2" step="0.1"',"1.4");
 }
 if(needA){
  const type=["date-difference","weekday-finder","days-in-month","iso-week"].includes(id)?"date":id==="timestamp-converter"?"number":id==="audio-cutter"||id==="audio-volume"||id==="audio-speed"||id==="percentage-calculator"||id==="random-number-generator"||id==="password-generator"||id==="lorem-generator"||id==="image-rotate"||id==="image-resizer"||id==="pdf-duplicate-page"?"number":"text";
  out+=field("a",A[id],type,type==="number"?'step="any"':"",id==="percentage-calculator"||id==="random-number-generator"||id==="audio-speed"?"1":id==="image-resizer"?"1920":"");
 }
 if(needB)out+=field("b",B[id],id==="date-difference"?"date":"number",id==="date-difference"?"":'step="any"',"");
 if(id==="image-resizer")out+=field("c",pt?"Qualidade (40–100)":"Quality (40–100)","number",'min="40" max="100" step="5"',"80");
 else if(needC)out+=field("c",pt?"Quantidade":"Count","number",'min="1" max="100" step="1"',"10");
 return out+'</div>';
}
function toolPage(t,lang){
 const pt=lang==="pt",locale=pt?"pt":"en",kind=kindOf(t),name=toolName(t,lang),desc=toolDesc(t,lang),seo=SEO_MAP.tools[t.id]?.[locale],fileTool=["image","pdf","audio"].includes(kind),multi=t.id==="pdf-merger"||t.id==="pdf-merge",route=(pt?"/pt":"")+t.path+"/";
 const labels=pt?{home:"Início",tools:"Ferramentas",workspace:"Área de trabalho",drop:"Seleciona ou arrasta o ficheiro",input:"Entrada",run:"Executar ferramenta",result:"Resultado",copy:"Copiar resultado",reset:"Reiniciar",local:"Processamento local",help:"Os dados e ficheiros são processados no teu dispositivo.",empty:"O resultado aparecerá aqui depois da execução.",favorite:"Guardar nos favoritos",ready:"Pronto para começar",output:"Descarregar resultado"}:{home:"Home",tools:"Tools",workspace:"Workspace",drop:"Choose or drop your file here",input:"Input",run:"Run tool",result:"Result",copy:"Copy result",reset:"Reset",local:"Local processing",help:"Your data and files are processed on your device.",empty:"Your result will appear here after processing.",favorite:"Save to favourites",ready:"Ready to start",output:"Download result"};
 const canonical=SITE+route;
 const seoSteps=fileTool
  ?(pt?["Seleciona ou arrasta o ficheiro que queres processar.","Escolhe as opções disponíveis e confirma os parâmetros.","Executa a ferramenta e descarrega o resultado."]:["Choose or drop the file you want to process.","Adjust the available options and confirm the settings.","Run the tool and download the result."])
  :(pt?["Introduz o texto ou os valores necessários, ou ajusta as opções disponíveis.","Executa a ferramenta para calcular, converter ou transformar o conteúdo.","Copia o resultado ou utiliza a opção de descarga, quando disponível."]:["Enter the required text or values, or adjust the available settings.","Run the tool to calculate, convert or transform the input.","Copy the result or use the download option when available."]);
 const seoContent='<section class="tool-seo-content"><span class="eyebrow">'+(pt?"GUIA RÁPIDO":"QUICK GUIDE")+'</span><h2>'+(pt?"Como utilizar: ":"How to use: ")+esc(seo?.h1||name)+'</h2><p>'+esc(seo?.description||desc)+'</p><ol>'+seoSteps.map(step=>'<li>'+esc(step)+'</li>').join("")+'</ol><h3>'+(pt?"Também podes precisar":"Related tools")+'</h3><div class="tool-related-links">'+tools.filter(other=>other.category===t.category&&other.id!==t.id).slice(0,4).map(other=>'<a href="'+prefix(lang)+other.path+'/">'+esc(SEO_MAP.tools[other.id]?.[locale]?.h1||toolName(other,lang))+' ↗</a>').join("")+'</div></section>';
 const noMainInput=["uuid-generator","password-generator","random-number-generator","lorem-generator","rgb-to-hex","percentage-calculator","unit-converter","date-difference","contrast-checker","weekday-finder","days-in-month","iso-week","timestamp-converter"].includes(t.id);
 let input=fileTool?'<label class="upload-panel"><input data-file type="file" accept="'+(kind==="image"?"image/*":kind==="pdf"?".pdf,application/pdf":"audio/*,.wav,.mp3,.m4a,.ogg")+'" '+(multi?"multiple":"")+'><span class="upload-icon">'+(kind==="pdf"?"PDF":kind==="audio"?"♫":"◈")+'</span><b data-file-name>'+labels.drop+'</b><small data-file-help>'+(multi?(pt?"Seleciona dois ou mais PDFs.":"Select two or more PDFs."):labels.help)+'</small><span class="upload-button">'+(pt?"Escolher ficheiro":"Choose file")+'</span></label>':(noMainInput?"":'<label class="field-label text-entry"><span>'+labels.input+'</span><textarea data-main-input rows="9" placeholder="'+(pt?"Escreve ou cola aqui o conteúdo…":"Type or paste your content here…")+'" spellcheck="false"></textarea></label>');
 return head(seo?.title||name+" | Nexauren",seo?.description||desc,canonical,lang,SITE+t.path+"/",SITE+"/pt"+t.path+"/")+'<body>'+header(lang,"tools",pt?t.path+"/":"/pt"+t.path+"/")+'<main id="main" class="page-main tool-page" data-tool-id="'+t.id+'" data-tool-kind="'+kind+'"><nav class="breadcrumbs"><a href="'+prefix(lang)+'/">'+labels.home+'</a><span>›</span><a href="'+(pt?"/pt/tools/":"/tools/")+'">'+labels.tools+'</a><span>›</span><a href="'+(pt?"/pt/tools/":"/tools/")+t.category+'/">'+esc(catName(cats.find(c=>c.id===t.category),lang))+'</a><span>›</span><span>'+esc(name)+'</span></nav><header class="tool-page-heading"><div><span class="eyebrow">NEXAUREN / '+esc(catName(cats.find(c=>c.id===t.category),lang).toUpperCase())+'</span><h1>'+esc(seo?.h1||name)+'</h1><p>'+esc(desc)+'</p></div><div class="heading-actions"><span class="status-pill"><i></i>'+labels.ready+'</span><button class="favorite-button" type="button" data-favorite data-favorite-id="'+t.id+'" data-favorite-title="'+esc(name)+'" data-favorite-href="'+route+'" aria-pressed="false">☆ <span>'+labels.favorite+'</span></button></div></header><div class="tool-layout"><section class="tool-panel"><div class="panel-heading"><div><span class="eyebrow">'+labels.workspace.toUpperCase()+'</span><h2>'+labels.workspace+'</h2></div><span class="local-pill">● '+labels.local+'</span></div><form data-tool-form>'+input+(fileTool?paramHtml(t.id,lang):paramHtml(t.id,lang))+(kind==="image"&&!["image-info","image-base64"].includes(t.id)?'<label class="field-label"><span>'+(pt?"Formato de saída":"Output format")+'</span><select data-format><option value="image/webp">WebP</option><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select></label>':"")+'<div class="engine-progress"><div class="progress-meta"><span data-progress-label>'+labels.ready+'</span><b data-progress-value>0%</b></div><div class="progress-track"><span data-progress-bar></span></div></div><button class="primary-button run-button" type="submit"><span data-run-label>'+labels.run+'</span><b>↗</b></button><p class="privacy-note">◈ '+labels.help+'</p></form></section><section class="tool-panel result-panel"><div class="panel-heading"><div><span class="eyebrow">NEXAUREN ENGINE</span><h2>'+labels.result+'</h2></div><span class="result-badge" data-result-badge>'+labels.ready+'</span></div><div class="result-empty" data-result-empty><span class="result-orbit">✦</span><p>'+labels.empty+'</p></div><pre class="tool-output" data-tool-output hidden></pre><div class="download-row" data-download-row hidden><div><b>'+labels.output+'</b><small data-download-name></small></div><a class="download-button" data-download href="#" download>'+labels.output+' ↓</a></div><div class="result-actions"><button type="button" class="secondary-button" data-copy disabled>'+labels.copy+'</button><button type="button" class="secondary-button" data-reset>'+labels.reset+'</button></div><p class="tool-error" data-tool-error hidden role="alert"></p></section></div><section class="trust-strip"><span>✓ '+labels.local+'</span><span>✓ '+(pt?"Sem instalação":"No installation")+'</span><span>✓ '+(pt?"Privacidade no dispositivo":"Device-first privacy")+'</span></section>'+seoContent+'</main>'+footer(lang).replace("</body>",'<script src="/tools-engine.js" defer></script></body>');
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
 const route=(pt?"/pt":"")+"/"+slug+"/";
 const canonical=SITE+route;
 const sections=(page.sections||[]).map((s,index)=>'<section class="info-section'+(slug==="story"?" story-chapter":"")+'"><span class="chapter-number">'+String(index+1).padStart(2,"0")+'</span><h2>'+esc(s[0])+'</h2>'+s.slice(1).map(p=>'<p>'+esc(p)+'</p>').join("")+'</section>').join("");
 const faqs=(page.faqs||[]).map(q=>'<details class="faq-item"><summary>'+esc(q[0])+'</summary><p>'+esc(q[1])+'</p></details>').join("");
 const storyIntro=slug==="story"?'<div class="story-intro">'+(pt?"Esta não é a história de uma empresa que já chegou ao destino. É a história de uma pessoa que decidiu construir algo real, um passo de cada vez.":"This is not the story of a company that has already reached its destination. It is the story of one person who decided to build something real, one step at a time.")+'</div>':"";
 const storyArtwork=slug==="story"?'<div class="story-founder-card"><span>'+(pt?"O CRIADOR":"THE CREATOR")+'</span><b>NEXAUREN</b><strong>'+(pt?"PROJECTO INDEPENDENTE":"INDEPENDENT PROJECT")+'</strong><small>'+(pt?"Uma pessoa. Uma visão em construção.":"One person. A vision in progress.")+'</small><i>'+(pt?"MOÇAMBIQUE":"MOZAMBIQUE")+'</i></div>':'<div class="hero-symbol"><img src="/nexauren-symbol.svg" alt=""></div>';
 const faqIntro=page.faqs?'<p class="info-lead">'+(slug==="app-development"?(pt?"Respostas sobre orçamento, prazos, plataformas e pedidos de desenvolvimento.":"Answers about pricing, timelines, platforms and project enquiries."):(pt?"Respostas directas às dúvidas mais comuns sobre a utilização dos serviços.":"Straightforward answers to common questions about using our services."))+'</p>':"";
 const serviceIntro=slug==="app-development"?'<section class="service-quick-actions"><a class="primary-button" href="#project-enquiry">'+(pt?"Pedir avaliação do projecto":"Request a project review")+' ↘</a><a class="secondary-button" href="'+(pt?"/pt/apps/":"/apps/")+'">'+(pt?"Ver aplicações Nexauren":"Explore Nexauren apps")+'</a><a class="secondary-button" href="'+(pt?"/pt/tools/":"/tools/")+'">'+(pt?"Explorar ferramentas":"Explore online tools")+'</a></section><section class="service-value-grid"><article><b>'+(pt?"Android e web":"Android and web")+'</b><span>'+(pt?"Aplicações e experiências digitais à medida.":"Custom apps and digital experiences.")+'</span></article><article><b>'+(pt?"Escopo claro":"Clear project scope")+'</b><span>'+(pt?"Funcionalidades e entregáveis definidos antes do início.":"Features and deliverables defined before work begins.")+'</span></article><article><b>'+(pt?"Proposta escrita":"Written proposal")+'</b><span>'+(pt?"Preço, prazo e condições apresentados com transparência.":"Transparent pricing, timing and project terms.")+'</span></article></section>':"";
 const serviceForm=slug==="app-development"?'<section class="request-panel" id="project-enquiry" aria-labelledby="project-enquiry-title"><div class="request-copy"><span class="eyebrow">'+(pt?"PEDIDO DE PROJECTO":"PROJECT ENQUIRY")+'</span><h2 id="project-enquiry-title">'+(pt?"Vamos analisar a tua ideia?":"Let us review your idea")+'</h2><p>'+(pt?"Descreve o que pretendes construir. O teu dispositivo abrirá a aplicação de e-mail com os detalhes preenchidos; revê a mensagem e envia-a para a Nexauren.":"Describe what you want to build. Your device will open your email app with the details filled in; review the message and send it to Nexauren.")+'</p></div><form data-app-request><label><span>'+(pt?"O teu nome":"Your name")+'</span><input name="name" maxlength="100" autocomplete="name" required></label><label><span>'+(pt?"E-mail para resposta":"Reply email")+'</span><input name="email" type="email" maxlength="160" autocomplete="email" required></label><label><span>'+(pt?"Plataforma pretendida":"Preferred platform")+'</span><select name="platform"><option value="Android">Android</option><option value="Web">Web</option><option value="Android and Web">Android + Web</option><option value="Other">'+(pt?"Outra / por definir":"Other / to discuss")+'</option></select></label><label><span>'+(pt?"Orçamento estimado (opcional)":"Estimated budget (optional)")+'</span><input name="budget" maxlength="80" placeholder="'+(pt?"Ex.: a combinar":"e.g. to be discussed")+'"></label><label class="request-wide"><span>'+(pt?"O que a aplicação deve fazer?":"What should the app do?")+'</span><textarea name="details" rows="5" maxlength="4000" required placeholder="'+(pt?"Indica o problema, as principais funcionalidades e quem vai utilizar a aplicação.":"Describe the problem, main features and who will use the app.")+'"></textarea></label><label class="request-consent request-wide"><input name="acknowledge" type="checkbox" required><span>'+(pt?"Confirmo que este é um pedido inicial de informação e que o escopo, o preço e as condições finais serão definidos por escrito.":"I understand this is an initial enquiry and that the final scope, price and terms will be set out in writing.")+'</span></label><button class="primary-button request-submit" type="submit">'+(pt?"Preparar pedido por e-mail":"Prepare email enquiry")+' ↗</button></form><p class="request-footnote">'+(pt?"Preferes escrever directamente? ":"Prefer to email directly? ")+'<a href="mailto:nexaurenstore@gmail.com">nexaurenstore@gmail.com</a></p></section>':"";
 const serviceShare=slug==="app-development"?'<section class="service-share"><div><b>'+(pt?"Conheces alguém que precisa de uma aplicação?":"Know someone who needs an app?")+'</b><span>'+(pt?"Partilha esta página com essa pessoa.":"Share this page with them.")+'</span></div><div class="service-share-actions"><a href="https://wa.me/?text='+encodeURIComponent((pt?"Desenvolvimento de aplicações Android e web pela Nexauren: ":"Custom Android and web app development by Nexauren: ")+canonical)+'" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a><a href="https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(canonical)+'" target="_blank" rel="noopener noreferrer">Facebook ↗</a><button type="button" data-share-copy>'+(pt?"Copiar ligação":"Copy link")+'</button></div></section>':"";
 let html=head(page.title+" | Nexauren",page.desc,canonical,lang,SITE+"/"+slug+"/",SITE+"/pt/"+slug+"/")+'<body>'+header(lang,"",pt?"/"+slug+"/":"/pt/"+slug+"/")+'<main id="main" class="page-main info-page" data-info-page="'+slug+'"><nav class="breadcrumbs"><a href="'+(pt?"/pt/":"/")+'">'+(pt?"Início":"Home")+'</a><span>›</span><span>'+esc(page.title)+'</span></nav><section class="page-hero"><div><span class="eyebrow">NEXAUREN / '+esc(slug.replace(/-/g," ").toUpperCase())+'</span><h1>'+esc(page.title)+'</h1><p>'+esc(page.desc)+'</p></div>'+storyArtwork+'</section>'+serviceIntro+'<article class="prose-card info-content"><p class="info-updated">'+(pt?"Última actualização: 1 de Dezembro de 2026":"Last updated: 1 December 2026")+'</p>'+storyIntro+faqIntro+sections+(page.faqs?'<div class="faq-list"><h2 class="faq-heading">'+(slug==="app-development"?(pt?"Perguntas frequentes sobre desenvolvimento de aplicações":"Custom app development FAQs"):(pt?"Perguntas frequentes":"Frequently asked questions"))+'</h2>'+faqs+'</div>':"")+'</article>'+serviceForm+serviceShare+'</main>'+footer(lang);
 if(slug==="app-development"){
  const script='<script>(function(){const form=document.querySelector("[data-app-request]");if(!form)return;form.addEventListener("submit",function(event){event.preventDefault();if(!form.reportValidity())return;const data=new FormData(form);const lines=['+JSON.stringify(pt?"Nome: ":"Name: ")+'+data.get("name"),'+JSON.stringify(pt?"E-mail para resposta: ":"Reply email: ")+'+data.get("email"),'+JSON.stringify(pt?"Tipo de aplicação: ":"App type: ")+'+data.get("platform"),'+JSON.stringify(pt?"Orçamento aproximado: ":"Estimated budget: ")+'+(data.get("budget")||'+JSON.stringify(pt?"Não indicado":"Not specified")+'),'+JSON.stringify(pt?"Detalhes do projecto:":"Project details:")+',data.get("details"),"",'+JSON.stringify(pt?"Pedido enviado através do formulário de consulta da Nexauren.":"Enquiry submitted through the Nexauren project form.")+'];const subject=encodeURIComponent('+JSON.stringify(pt?"Pedido de desenvolvimento de aplicação Nexauren":"Nexauren app development enquiry")+');const body=encodeURIComponent(lines.join(String.fromCharCode(10)));const mailto="mailto:nexaurenstore@gmail.com?subject="+subject+"&body="+body;window.location.assign(mailto);});})();</script>';
  const schema={"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":canonical+"#webpage","url":canonical,"name":page.title,"description":page.desc,"inLanguage":pt?"pt-PT":"en"},{"@type":"Service","@id":canonical+"#service","name":pt?"Desenvolvimento de aplicações Android e web":"Custom Android and web app development","serviceType":pt?["Desenvolvimento de aplicações Android","Desenvolvimento de aplicações web","Software personalizado"]:["Android app development","Web application development","Custom software"],"description":page.desc,"provider":{"@type":"Organization","name":"Nexauren","url":SITE},"areaServed":{"@type":"Country","name":"Mozambique"},"availableChannel":{"@type":"ServiceChannel","serviceUrl":canonical,"availableLanguage":pt?["Portuguese","English"]:["English","Portuguese"]}},{"@type":"BreadcrumbList","@id":canonical+"#breadcrumb","itemListElement":[{"@type":"ListItem","position":1,"name":pt?"Início":"Home","item":SITE+(pt?"/pt/":"/")},{"@type":"ListItem","position":2,"name":page.title,"item":canonical}]},{"@type":"FAQPage","mainEntity":(page.faqs||[]).map(q=>({"@type":"Question","name":q[0],"acceptedAnswer":{"@type":"Answer","text":q[1]}}))}]};
  const schemaScript='<script type="application/ld+json">'+JSON.stringify(schema).replace(/</g,"\\u003c")+'</script>';
  const shareScript='<script>document.querySelector("[data-share-copy]")?.addEventListener("click",async function(){const button=this;const done='+(pt?'"Ligação copiada"':'"Link copied"')+';try{await navigator.clipboard.writeText(window.location.href);button.textContent=done;}catch(error){const field=document.createElement("textarea");field.value=window.location.href;document.body.appendChild(field);field.select();const copied=document.execCommand("copy");field.remove();button.textContent=copied?done:'+(pt?'"Não foi possível copiar"':'"Could not copy"')+';}});</script>';
  html=html.replace("</head>",schemaScript+"</head>");
  html=html.replace("</body>",script+shareScript+"</body>");
 }
 return html;
}
function accountPage(lang){
 const pt=lang==="pt",route=(pt?"/pt":"")+"/account/";
 const title=pt?"Nexauren ID | Conta pessoal":"Nexauren ID | Personal account";
 const desc=pt?"Inicia sessão para guardar favoritos e sincronizar a actividade entre dispositivos.":"Sign in to save favourites and synchronise activity across devices.";
 return head(title,desc,SITE+route,lang,SITE+"/account/",SITE+"/pt/account/")+'<body>'+header(lang,"",pt?"/account/":"/pt/account/")+'<main id="main" class="page-main account-page"><section class="page-hero"><div><span class="eyebrow">NEXAUREN ID / PERSONAL SPACE</span><h1>'+(pt?"O teu espaço.<br>Tudo organizado.":"Your space.<br>Everything in order.")+'</h1><p>'+(pt?"Inicia sessão para guardar favoritos e consultar a tua actividade nos teus dispositivos.":"Sign in to save favourites and keep your recent activity available across your devices.")+'</p></div><div class="hero-symbol"><img src="/nexauren-symbol.svg" alt=""></div></section><div id="account-root"><div class="loading-card"><span class="spinner"></span><b>'+(pt?"A preparar a tua conta…":"Preparing your account…")+'</b><p>'+(pt?"A ligar ao Firebase Authentication.":"Connecting securely to Firebase Authentication.")+'</p></div></div></main>'+footer(lang);
}
  const lang=language==="pt"?"pt":"en";
  let normalized=String(pathname||"/");
  while(normalized.length>1&&normalized.endsWith("/"))normalized=normalized.slice(0,-1);
  const localPath=lang==="pt"
    ? (normalized==="/pt" ? "/" : normalized.startsWith("/pt/") ? normalized.slice(3)||"/" : normalized)
    : normalized;
  if(localPath==="/tools")return directory(lang);
  if(localPath==="/account")return accountPage(lang);
  const infoSlug=localPath.slice(1);
  if(["about","contact","privacy","terms","cookies","faq","story","legal-notice"].includes(infoSlug)&&localPath==="/"+infoSlug)return infoPage(infoSlug,lang);
  if(localPath.startsWith("/tools/")){
    const category=cats.find(item=>localPath==="/tools/"+item.id);
    if(category)return categoryPage(category,lang);
    const tool=tools.find(item=>item.path===localPath);
    if(!tool)return null;
    const authoredPages=new Set(["dynamic-qr-code-generator-free","qr-code-generator","qr-code-scanner","uid-generator","wifi-qr-code-generator"]);
    if(authoredPages.has(tool.id))return null;
    return toolPage(tool,lang);
  }
  return null;
}
