import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";

const SITE="https://nexaurenstory.com";
const dist=join(process.cwd(),"dist");
const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
const en=JSON.parse(await readFile("public/translations/en.json","utf8"));
const esc=(v="")=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const english=v=>en[v]||v;
const put=async(path,content)=>{await mkdir(dirname(path),{recursive:true});await writeFile(path,content,"utf8");};
const fileFor=route=>join(dist,route.replace(/^\/+/, ""), "index.html");
const prefix=lang=>lang==="pt"?"/pt":"";
const cats=active.categories,tools=active.tools;
await rm(dist,{recursive:true,force:true});
await cp("public",dist,{recursive:true});
await put(join(dist,"data","activeTools.json"),JSON.stringify(active));

function head(title,desc,canonical,lang,altEn,altPt){
  const locale=lang==="pt"?"pt-PT":"en";
  return '<!doctype html><html lang="'+locale+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#8CCEFF"><meta name="description" content="'+esc(desc)+'"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="'+canonical+'"><link rel="alternate" hreflang="en" href="'+(altEn||canonical)+'"><link rel="alternate" hreflang="pt-PT" href="'+(altPt||canonical)+'"><link rel="icon" href="/nexauren-symbol.svg" type="image/svg+xml"><link rel="stylesheet" href="/site-static.css"><meta property="og:type" content="website"><meta property="og:site_name" content="Nexauren"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:url" content="'+canonical+'"><meta property="og:image" content="'+SITE+'/og-cover.svg"><title>'+esc(title)+'</title></head>';
}
function header(lang,current,alternate){
 const pt=lang==="pt",p=prefix(lang);
 const L=pt?{home:"Início",tools:"Ferramentas",apps:"Aplicações",about:"Sobre",contact:"Contacto",account:"Conta",other:"EN",otherHref:"/",otherLang:"en"}:{home:"Home",tools:"Tools",apps:"Apps",about:"About",contact:"Contact",account:"Account",other:"PT",otherHref:"/pt/",otherLang:"pt-PT"};
 const home=p+"/",toolsHref=pt?"/pt/tools/":"/tools/",appsHref=pt?"/pt/apps/":"/apps/";
 return '<a class="skip-link" href="#main">'+(pt?"Saltar para o conteúdo":"Skip to content")+'</a><div class="site-shell"><header class="site-header"><a class="brand" href="'+home+'"><img src="/nexauren-symbol.svg" alt=""><span>Nexauren</span></a><nav class="desktop-nav"><a href="'+home+'" '+(current==="home"?'aria-current="page"':"")+'>'+L.home+'</a><a href="'+toolsHref+'" '+(current==="tools"?'aria-current="page"':"")+'>'+L.tools+'</a><a href="'+appsHref+'" '+(current==="apps"?'aria-current="page"':"")+'>'+L.apps+'</a><a href="'+(pt?"/pt/about/":"/about/")+'">'+L.about+'</a><a href="'+(pt?"/pt/contact/":"/contact/")+'">'+L.contact+'</a></nav><div class="header-actions"><a class="language-link" href="'+(alternate||L.otherHref)+'" hreflang="'+L.otherLang+'">'+L.other+'</a><a class="account-link" href="'+(pt?"/pt/account/":"/account/")+'">'+L.account+'</a><button class="menu-toggle" data-menu-toggle type="button" aria-expanded="false" aria-label="'+(pt?"Abrir menu":"Open menu")+'"><span></span><span></span><span></span></button></div></header><nav class="mobile-nav" data-mobile-menu><a href="'+home+'">'+L.home+'</a><a href="'+toolsHref+'">'+L.tools+'</a><a href="'+appsHref+'">'+L.apps+'</a><a href="'+(pt?"/pt/about/":"/about/")+'">'+L.about+'</a><a href="'+(pt?"/pt/contact/":"/contact/")+'">'+L.contact+'</a><a href="'+(pt?"/pt/account/":"/account/")+'">'+L.account+'</a></nav>';
}
function footer(lang){
 const pt=lang==="pt";
 return '<footer class="site-footer"><div class="footer-brand"><img src="/nexauren-symbol.svg" alt=""><div><b>Nexauren</b><span>'+(pt?"Tecnologia prática. Possibilidades maiores.":"Practical technology. Greater possibilities.")+'</span></div></div><nav><a href="'+(pt?"/pt/tools/":"/tools/")+'">'+(pt?"Ferramentas":"Tools")+'</a><a href="'+(pt?"/pt/apps/":"/apps/")+'">'+(pt?"Aplicações":"Apps")+'</a><a href="'+(pt?"/pt/about/":"/about/")+'">'+(pt?"Sobre":"About")+'</a><a href="'+(pt?"/pt/contact/":"/contact/")+'">'+(pt?"Contacto":"Contact")+'</a><a href="'+(pt?"/pt/privacy/":"/privacy/")+'">'+(pt?"Privacidade":"Privacy")+'</a><a href="'+(pt?"/pt/terms/":"/terms/")+'">'+(pt?"Termos":"Terms")+'</a><a href="https://www.nexaurenstory.com/">Nexauren News ↗</a></nav><small>© 2026 Nexauren. '+(pt?"Todos os direitos reservados.":"All rights reserved.")+'</small></footer></div><script src="/site-static.js" defer></script><script type="module" src="/account.js"></script></body></html>';
}
function catName(cat,lang){return lang==="pt"?cat.name:english(cat.name);}
function toolName(tool,lang){return lang==="pt"?tool.name:english(tool.name);}
function toolDesc(tool,lang){return lang==="pt"?tool.description:english(tool.description);}
function toolCard(tool,lang){
 const cat=cats.find(c=>c.id===tool.category);
 const search=[tool.name,tool.description,english(tool.name),english(tool.description),cat?cat.name:"",cat?english(cat.name):""].join(" ");
 return '<a class="tool-card" data-directory-tool data-category="'+tool.category+'" data-search-values="'+esc(search)+'" href="'+prefix(lang)+tool.path+'/"><span class="tool-card-icon">'+esc(tool.icon||"✦")+'</span><span class="tool-card-category">'+esc(catName(cat,lang))+'</span><h3>'+esc(toolName(tool,lang))+'</h3><p>'+esc(toolDesc(tool,lang))+'</p><b>'+(lang==="pt"?"Abrir ferramenta":"Open tool")+' ↗</b></a>';
}
function directory(lang){
 const pt=lang==="pt",title=pt?"Ferramentas online | Nexauren":"Free online tools | Nexauren",desc=pt?"Ferramentas online para imagem, PDF, texto, áudio, conversão e produtividade.":"Online tools for images, PDFs, text, audio, conversion and everyday productivity.";
 const route=pt?"/pt/tools/":"/tools/",altEn=SITE+"/tools/",altPt=SITE+"/pt/tools/";
 const labels=pt?{eyebrow:"ESPAÇO DE FERRAMENTAS",h1:"O que precisas de resolver?",intro:"Pesquisa pelo teu objetivo ou escolhe uma categoria. As ferramentas compatíveis processam os teus ficheiros no navegador.",placeholder:"Pesquisa por tarefa, ficheiro ou palavra...",quick:"PESQUISAS RÁPIDAS",all:"Todas",results:"Ferramentas disponíveis",empty:"Não encontrámos resultados.",clear:"Limpar pesquisa"}:{eyebrow:"TOOLS WORKSPACE",h1:"What do you need to get done?",intro:"Search by goal or choose a category. Compatible tools process your files directly in your browser.",placeholder:"Search by task, file or keyword...",quick:"QUICK SEARCHES",all:"All tools",results:"Available tools",empty:"No matching tools were found.",clear:"Clear search"};
 const filters=[{id:"all",name:labels.all}].concat(cats.map(c=>({id:c.id,name:catName(c,lang)}))).map(c=>'<button type="button" class="filter-chip'+(c.id==="all"?" is-active":"")+'" data-directory-filter="'+c.id+'" aria-pressed="'+(c.id==="all")+'">'+esc(c.name)+'</button>').join("");
 return head(title,desc,SITE+route,lang,altEn,altPt)+'<body>'+header(lang,"tools",pt?"/tools/":"/pt/tools/")+'<main id="main" class="page-main"><section class="page-hero"><div><span class="eyebrow">'+labels.eyebrow+'</span><h1>'+labels.h1+'</h1><p>'+labels.intro+'</p></div><div class="hero-symbol"><img src="/nexauren-symbol.svg" alt=""></div></section><section class="directory-controls"><label class="search-field"><span>⌕</span><input data-directory-search type="search" placeholder="'+labels.placeholder+'" aria-label="'+labels.placeholder+'"><button type="button" data-directory-clear hidden>×</button></label><div class="quick-search"><b>'+labels.quick+'</b><button type="button" data-directory-suggestion="pdf">PDF</button><button type="button" data-directory-suggestion="'+(pt?"imagem":"image")+'">'+(pt?"Imagem":"Image")+'</button><button type="button" data-directory-suggestion="qr code">QR Code</button><button type="button" data-directory-suggestion="'+(pt?"texto":"text")+'">'+(pt?"Texto":"Text")+'</button></div><div class="filter-row" role="group">'+filters+'</div></section><div class="directory-heading"><div><span class="eyebrow">'+labels.results+'</span><h2>'+tools.length+' '+(pt?"ferramentas":"tools")+'</h2></div><span class="result-count" data-directory-count></span></div><div class="tool-grid" data-directory-grid>'+tools.map(t=>toolCard(t,lang)).join("")+'</div><section class="empty-state" data-directory-empty hidden><b>'+labels.empty+'</b><button type="button" data-directory-reset>'+labels.clear+'</button></section></main>'+footer(lang);
}
function categoryPage(cat,lang){
 const pt=lang==="pt",name=catName(cat,lang),desc=pt?cat.description:english(cat.description),subset=tools.filter(t=>t.category===cat.id),route=(pt?"/pt/tools/":"/tools/")+cat.id+"/";
 return head(name+" | Nexauren",desc,SITE+route,lang,SITE+"/tools/"+cat.id+"/",SITE+"/pt/tools/"+cat.id+"/")+'<body>'+header(lang,"tools",pt?"/tools/"+cat.id+"/":"/pt/tools/"+cat.id+"/")+'<main id="main" class="page-main"><nav class="breadcrumbs"><a href="'+prefix(lang)+'/">'+(pt?"Início":"Home")+'</a><span>›</span><a href="'+(pt?"/pt/tools/":"/tools/")+'">'+(pt?"Ferramentas":"Tools")+'</a><span>›</span><span>'+esc(name)+'</span></nav><section class="page-hero compact"><div><span class="eyebrow">'+(pt?"CATEGORIA":"CATEGORY")+' / '+String(cats.indexOf(cat)+1).padStart(2,"0")+'</span><h1>'+esc(name)+'</h1><p>'+esc(desc)+'</p></div><div class="hero-symbol category-mark">'+esc(cat.icon||"✦")+'</div></section><div class="directory-heading"><div><span class="eyebrow">'+(pt?"FERRAMENTAS DESTA CATEGORIA":"TOOLS IN THIS CATEGORY")+'</span><h2>'+subset.length+' '+(pt?"opções disponíveis":"available tools")+'</h2></div></div><div class="tool-grid">'+subset.map(t=>toolCard(t,lang)).join("")+'</div></main>'+footer(lang);
}
function kindOf(t){if(["image","pdf","audio"].includes(t.category))return t.category;if(t.category==="calculators")return "calculators";if(t.category==="colors")return "colors";if(t.category==="dates"||t.id==="timestamp-converter")return "dates";return "text";}
function paramHtml(id,lang){
 const pt=lang==="pt";
 const A={"text-case-converter":pt?"Formato (camelCase, snake_case…)":"Format (camelCase, snake_case…)","text-find-replace":pt?"Texto a localizar":"Text to find","pdf-split":pt?"Intervalos de páginas (ex.: 1-3,5)":"Page ranges (e.g. 1-3,5)","pdf-splitter":pt?"Intervalos de páginas":"Page ranges","pdf-remove-pages":pt?"Páginas a remover":"Pages to remove","pdf-reorder-pages":pt?"Nova ordem (ex.: 3,1,2)":"New order (e.g. 3,1,2)","pdf-duplicate-page":pt?"Número da página":"Page number","image-rotate":pt?"Ângulo em graus":"Angle in degrees","image-cropper":pt?"Largura do corte (px)":"Crop width (px)","image-resizer":pt?"Largura máxima (px)":"Maximum width (px)","image-compressor":pt?"Qualidade (1–100)":"Quality (1–100)","image-watermark":pt?"Texto da marca de água":"Watermark text","audio-cutter":pt?"Início em segundos":"Start in seconds","audio-volume":pt?"Ganho em dB":"Gain in dB","audio-speed":pt?"Velocidade (0,5–2)":"Speed (0.5–2)","password-generator":pt?"Comprimento":"Length","random-number-generator":pt?"Valor mínimo":"Minimum value","percentage-calculator":pt?"Valor":"Value","unit-converter":pt?"Valor":"Value","date-difference":pt?"Segunda data":"Second date","lorem-generator":pt?"Número de palavras":"Word count","regex-tester":pt?"Expressão regular":"Regular expression","contrast-checker":pt?"Segunda cor HEX":"Second HEX colour","rgb-to-hex":"Canal vermelho (R)"};
 const B={"text-find-replace":pt?"Substituir por":"Replace with","pdf-split":pt?"Páginas (opcional)":"Pages (optional)","pdf-splitter":pt?"Páginas (opcional)":"Pages (optional)","pdf-reorder-pages":pt?"Sequência (opcional)":"Sequence (optional)","image-cropper":pt?"Altura do corte (px)":"Crop height (px)","image-resizer":pt?"Altura máxima (px)":"Maximum height (px)","audio-cutter":pt?"Fim em segundos (0 = fim)":"End in seconds (0 = end)","random-number-generator":pt?"Valor máximo":"Maximum value","unit-converter":pt?"Conversão (ex.: km-mi)":"Conversion (e.g. km-mi)","percentage-calculator":"Percentagem (%)","date-difference":pt?"Primeira data":"First date","contrast-checker":pt?"Primeira cor HEX":"First HEX colour","rgb-to-hex":"Canal verde (G)"};
 const needA=["text-case-converter","text-find-replace","pdf-split","pdf-splitter","pdf-remove-pages","pdf-reorder-pages","pdf-duplicate-page","image-rotate","image-cropper","image-resizer","image-compressor","image-watermark","audio-cutter","audio-volume","audio-speed","password-generator","random-number-generator","percentage-calculator","unit-converter","date-difference","lorem-generator","regex-tester","contrast-checker","rgb-to-hex"].includes(id);
 const needB=["text-find-replace","pdf-split","pdf-splitter","pdf-reorder-pages","image-cropper","image-resizer","audio-cutter","random-number-generator","unit-converter","percentage-calculator","date-difference","contrast-checker","rgb-to-hex"].includes(id);
 const needC=["random-number-generator","rgb-to-hex"].includes(id);
 let out='<div class="parameter-grid">';
 if(needA)out+='<label class="field-label"><span>'+esc(A[id]||(pt?"Opção":"Option"))+'</span><input data-param="a" type="'+(id==="date-difference"?"date":"text")+'"></label>';
 if(needB)out+='<label class="field-label"><span>'+esc(B[id]||(pt?"Segundo valor":"Second value"))+'</span><input data-param="b" type="'+(id==="date-difference"?"date":"text")+'"></label>';
 if(needC)out+='<label class="field-label"><span>'+(pt?"Terceiro valor":"Third value")+'</span><input data-param="c"></label>';
 return out+'</div>';
}
function toolPage(t,lang){
 const pt=lang==="pt",kind=kindOf(t),name=toolName(t,lang),desc=toolDesc(t,lang),fileTool=["image","pdf","audio"].includes(kind),multi=t.id==="pdf-merger"||t.id==="pdf-merge",route=(pt?"/pt":"")+t.path+"/";
 const labels=pt?{home:"Início",tools:"Ferramentas",workspace:"Área de trabalho",drop:"Seleciona ou arrasta o ficheiro",input:"Entrada",run:"Executar ferramenta",result:"Resultado",copy:"Copiar resultado",reset:"Reiniciar",local:"Processamento local",help:"Os dados e ficheiros são processados no teu dispositivo.",empty:"O resultado aparecerá aqui depois da execução.",favorite:"Guardar nos favoritos",ready:"Pronto para começar",output:"Descarregar resultado"}:{home:"Home",tools:"Tools",workspace:"Workspace",drop:"Choose or drop your file here",input:"Input",run:"Run tool",result:"Result",copy:"Copy result",reset:"Reset",local:"Local processing",help:"Your data and files are processed on your device.",empty:"Your result will appear here after processing.",favorite:"Save to favourites",ready:"Ready to start",output:"Download result"};
 const canonical=SITE+route;
 const noMainInput=["uuid-generator","password-generator","random-number-generator","lorem-generator","rgb-to-hex","percentage-calculator","unit-converter","date-difference"].includes(t.id);
 let input=fileTool?'<label class="upload-panel"><input data-file type="file" accept="'+(kind==="image"?"image/*":kind==="pdf"?".pdf,application/pdf":"audio/*,.wav,.mp3,.m4a,.ogg")+'" '+(multi?"multiple":"")+'><span class="upload-icon">'+(kind==="pdf"?"PDF":kind==="audio"?"♫":"◈")+'</span><b data-file-name>'+labels.drop+'</b><small data-file-help>'+(multi?(pt?"Seleciona dois ou mais PDFs.":"Select two or more PDFs."):labels.help)+'</small><span class="upload-button">'+(pt?"Escolher ficheiro":"Choose file")+'</span></label>':(noMainInput?"":'<label class="field-label text-entry"><span>'+labels.input+'</span><textarea data-main-input rows="9" placeholder="'+(pt?"Escreve ou cola aqui o conteúdo…":"Type or paste your content here…")+'" spellcheck="false"></textarea></label>');
 return head(name+" | Nexauren",desc,canonical,lang,SITE+t.path+"/",SITE+"/pt"+t.path+"/")+'<body>'+header(lang,"tools",pt?t.path+"/":"/pt"+t.path+"/")+'<main id="main" class="page-main tool-page" data-tool-id="'+t.id+'" data-tool-kind="'+kind+'"><nav class="breadcrumbs"><a href="'+prefix(lang)+'/">'+labels.home+'</a><span>›</span><a href="'+(pt?"/pt/tools/":"/tools/")+'">'+labels.tools+'</a><span>›</span><a href="'+(pt?"/pt/tools/":"/tools/")+t.category+'/">'+esc(catName(cats.find(c=>c.id===t.category),lang))+'</a><span>›</span><span>'+esc(name)+'</span></nav><header class="tool-page-heading"><div><span class="eyebrow">NEXAUREN / '+esc(catName(cats.find(c=>c.id===t.category),lang).toUpperCase())+'</span><h1>'+esc(name)+'</h1><p>'+esc(desc)+'</p></div><div class="heading-actions"><span class="status-pill"><i></i>'+labels.ready+'</span><button class="favorite-button" type="button" data-favorite data-favorite-id="'+t.id+'" data-favorite-title="'+esc(name)+'" data-favorite-href="'+route+'" aria-pressed="false">☆ <span>'+labels.favorite+'</span></button></div></header><div class="tool-layout"><section class="tool-panel"><div class="panel-heading"><div><span class="eyebrow">'+labels.workspace.toUpperCase()+'</span><h2>'+labels.workspace+'</h2></div><span class="local-pill">● '+labels.local+'</span></div><form data-tool-form>'+input+(fileTool?paramHtml(t.id,lang):paramHtml(t.id,lang))+(t.id==="image-convert"?'<label class="field-label"><span>'+(pt?"Formato de saída":"Output format")+'</span><select data-format><option value="image/webp">WebP</option><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select></label>':"")+'<div class="engine-progress"><div class="progress-meta"><span data-progress-label>'+labels.ready+'</span><b data-progress-value>0%</b></div><div class="progress-track"><span data-progress-bar></span></div></div><button class="primary-button run-button" type="submit"><span data-run-label>'+labels.run+'</span><b>↗</b></button><p class="privacy-note">◈ '+labels.help+'</p></form></section><section class="tool-panel result-panel"><div class="panel-heading"><div><span class="eyebrow">NEXAUREN ENGINE</span><h2>'+labels.result+'</h2></div><span class="result-badge" data-result-badge>'+labels.ready+'</span></div><div class="result-empty" data-result-empty><span class="result-orbit">✦</span><p>'+labels.empty+'</p></div><pre class="tool-output" data-tool-output hidden></pre><div class="download-row" data-download-row hidden><div><b>'+labels.output+'</b><small data-download-name></small></div><a class="download-button" data-download href="#" download>'+labels.output+' ↓</a></div><div class="result-actions"><button type="button" class="secondary-button" data-copy disabled>'+labels.copy+'</button><button type="button" class="secondary-button" data-reset>'+labels.reset+'</button></div><p class="tool-error" data-tool-error hidden role="alert"></p></section></div><section class="trust-strip"><span>✓ '+labels.local+'</span><span>✓ '+(pt?"Sem instalação":"No installation")+'</span><span>✓ '+(pt?"Privacidade no dispositivo":"Device-first privacy")+'</span></section></main>'+footer(lang).replace("</body>",'<script src="/tools-engine.js" defer></script></body>');
}

const apps=[
 {slug:"image-tools",code:"IT",name:"Image Tools: Edit & Resize",desc:"Edit, resize, crop, compress and convert images on Android.",pt:"Edita, redimensiona, recorta, comprime e converte imagens no Android."},
 {slug:"pdf-max",code:"PDF",name:"PDF Max: PDF Editor, Reader & Converter",desc:"Read, organise, edit, compress and convert PDF documents.",pt:"Lê, organiza, edita, comprime e converte documentos PDF."},
 {slug:"qr-studio",code:"QR",name:"QR Studio",desc:"Create, customise, scan and organise QR Codes and barcodes.",pt:"Cria, personaliza, lê e organiza QR Codes e códigos de barras."},
 {slug:"archiver",code:"AR",name:"Archiver",desc:"Manage and organise compressed files on Android.",pt:"Gere e organiza ficheiros compactados no Android."},
 {slug:"music-player",code:"MP",name:"Music Player",desc:"Listen to and organise audio files stored on your device.",pt:"Ouve e organiza ficheiros de áudio guardados no dispositivo."}
];
function appDirectory(lang){
 const pt=lang==="pt",route=pt?"/pt/apps/":"/apps/",title=pt?"Aplicações Android | Nexauren Store":"Android apps | Nexauren Store",desc=pt?"Descobre as aplicações Android desenvolvidas pela Nexauren.":"Discover Android applications developed by Nexauren.";
 const cards=apps.map(a=>'<a class="app-list-card" href="'+route+a.slug+'/"><span class="app-code">'+a.code+'</span><span><b>'+a.name+'</b><small>'+(pt?a.pt:a.desc)+'</small><strong>'+(pt?"Ver aplicação":"View app")+' ↗</strong></span></a>').join("");
 return head(title,desc,SITE+route,lang,SITE+"/apps/",SITE+"/pt/apps/")+'<body>'+header(lang,"apps",pt?"/apps/":"/pt/apps/")+'<main id="main" class="page-main"><section class="page-hero"><div><span class="eyebrow">NEXAUREN / ANDROID</span><h1>'+(pt?"Aplicações criadas para o dia a dia.":"Apps designed for everyday use.")+'</h1><p>'+desc+'</p></div><div class="hero-symbol"><img src="/nexauren-symbol.svg" alt=""></div></section><section class="app-list-grid" data-store-catalog>'+cards+'</section></main>'+footer(lang).replace("</body>",'<script type="module" src="/store-catalog.js"></script></body>');
}
function infoPage(slug,lang){
 const pt=lang==="pt";
 const pages={
 about:pt?["Sobre a Nexauren","Tecnologia útil, experiências simples e produtos digitais construídos com intenção.","A Nexauren desenvolve ferramentas online e aplicações Android para tornar tarefas digitais mais acessíveis. A plataforma é pensada para funcionar em diferentes dispositivos, com informação clara e atenção à privacidade."]:["About Nexauren","Useful technology, clear experiences and digital products built with purpose.","Nexauren develops online tools and Android apps to make everyday digital tasks more accessible, with clear information and attention to privacy."],
 contact:pt?["Contacto","Estamos a construir a Nexauren. Para questões, comentários ou colaboração, acompanha os nossos canais oficiais.","Para questões relacionadas com uma aplicação, indica o nome do produto, a versão e os passos para reproduzir o problema."]:["Contact","We are building Nexauren. For questions, feedback or collaboration, follow our official channels.","For app-related questions, include the product name, version and steps to reproduce the issue."],
 privacy:pt?["Privacidade","A tua privacidade importa. As ferramentas compatíveis processam os ficheiros diretamente no navegador.","As ferramentas locais não enviam ficheiros para os servidores da Nexauren. Conta, favoritos e QR dinâmicos utilizam Firebase para guardar os dados necessários."]:["Privacy","Your privacy matters. Compatible tools process files directly in your browser.","Local tools do not upload files to Nexauren servers. Accounts, favourites and dynamic QR codes use Firebase to store the information required."],
 terms:pt?["Termos de utilização","Utiliza as ferramentas e aplicações da Nexauren de forma responsável.","Confirma resultados importantes e mantém cópias dos ficheiros originais. Não utilizes a plataforma para atividades ilegais, abusivas ou prejudiciais."]:["Terms of use","Use Nexauren tools and applications responsibly.","Verify important results and keep copies of original files. Do not use the platform for illegal, abusive or harmful activities."]
 };
 const v=pages[slug],route="/"+slug+"/",canonical=SITE+(pt?"/pt":"")+route;
 return head(v[0]+" | Nexauren",v[1],canonical,lang,SITE+route,SITE+"/pt"+route)+'<body>'+header(lang,"",pt?route:"/pt"+route)+'<main id="main" class="page-main"><section class="page-hero"><div><span class="eyebrow">NEXAUREN / '+slug.toUpperCase()+'</span><h1>'+v[0]+'</h1><p>'+v[1]+'</p></div><div class="hero-symbol"><img src="/nexauren-symbol.svg" alt=""></div></section><article class="prose-card"><h2>'+(pt?"A nossa abordagem":"Our approach")+'</h2><p>'+v[2]+'</p>'+(slug==="contact"?'<div class="social-links"><a href="https://www.facebook.com/nexaurentech">Facebook ↗</a><a href="https://www.youtube.com/@Nexauren">YouTube ↗</a><a href="https://bsky.app/profile/nexauren.bsky.social">Bluesky ↗</a></div>':"")+'</article></main>'+footer(lang);
}
function accountPage(lang){
 const pt=lang==="pt",route=(pt?"/pt":"")+"/account/";
 const title=pt?"Nexauren ID | Conta pessoal":"Nexauren ID | Personal account";
 const desc=pt?"Inicia sessão para guardar favoritos e sincronizar a actividade entre dispositivos.":"Sign in to save favourites and synchronise activity across devices.";
 return head(title,desc,SITE+route,lang,SITE+"/account/",SITE+"/pt/account/")+'<body>'+header(lang,"",pt?"/account/":"/pt/account/")+'<main id="main" class="page-main account-page"><section class="page-hero"><div><span class="eyebrow">NEXAUREN ID / PERSONAL SPACE</span><h1>'+(pt?"O teu espaço.<br>Tudo organizado.":"Your space.<br>Everything in order.")+'</h1><p>'+(pt?"Inicia sessão para guardar favoritos e consultar a tua actividade nos teus dispositivos.":"Sign in to save favourites and keep your recent activity available across your devices.")+'</p></div><div class="hero-symbol"><img src="/nexauren-symbol.svg" alt=""></div></section><div id="account-root"><div class="loading-card"><span class="spinner"></span><b>'+(pt?"A preparar a tua conta…":"Preparing your account…")+'</b><p>'+(pt?"A ligar ao Firebase Authentication.":"Connecting securely to Firebase Authentication.")+'</p></div></div></main>'+footer(lang);
}

for(const lang of ["en","pt"]){
 const base=lang==="pt"?"/pt/tools":"/tools";
 await put(fileFor(base),directory(lang));
 for(const cat of cats)await put(fileFor(base+"/"+cat.id),categoryPage(cat,lang));
 for(const tool of tools){
  const route=(lang==="pt"?"/pt":"")+tool.path;
  const target=fileFor(route);
  try{await readFile(target,"utf8");}
  catch{await put(target,toolPage(tool,lang));}
 }
 await put(fileFor(lang==="pt"?"/pt/apps":"/apps"),appDirectory(lang));
}
for(const lang of ["en","pt"])for(const slug of ["about","contact","privacy","terms"])await put(fileFor((lang==="pt"?"/pt":"")+"/"+slug),infoPage(slug,lang));
await put(fileFor("/account"),accountPage("en"));
await put(fileFor("/pt/account"),accountPage("pt"));
await put(join(dist,"404.html"),head("Page not found | Nexauren","The requested page could not be found.",SITE+"/404","en")+ '<body><main class="not-found"><img src="/nexauren-symbol.svg" alt=""><h1>We can’t find that page.</h1><p>It may have moved or the address may be incorrect.</p><a class="primary-button" href="/">Return home</a></main><script src="/site-static.js" defer></script></body></html>');

async function walk(folder){
 for(const entry of await readdir(folder,{withFileTypes:true})){
  const path=join(folder,entry.name);
  if(entry.isDirectory()){await walk(path);continue;}
  if(!entry.isFile()||!entry.name.endsWith(".html")||path.includes(join("dist","r","index.html")))continue;
  let html=await readFile(path,"utf8");
  const isPortuguese=html.includes('<html lang="pt-PT"');
  html=html.replace(/<meta name="theme-color" content="[^"]*">/i,'<meta name="theme-color" content="#8CCEFF">');
  html=html.replaceAll('<link rel="icon" href="/favicon.png" type="image/png">',"");
  html=html.replaceAll('<link rel="icon" href="/favicon.svg" type="image/svg+xml">',"");
  if(!html.includes('href="/nexauren-symbol.svg"'))html=html.replace("</head>",'<link rel="icon" href="/nexauren-symbol.svg" type="image/svg+xml">\n</head>');
  html=html.replaceAll("https://nexaurenstory.com/favicon.svg","https://nexaurenstory.com/nexauren-symbol.svg");
  if(isPortuguese){
    const localizedRoutes=[["/about","/pt/about/"],["/contact","/pt/contact/"],["/privacy","/pt/privacy/"],["/terms","/pt/terms/"],["/account","/pt/account/"]];
    for(const [from,to] of localizedRoutes){
      html=html.replaceAll('href="'+from+'"','href="'+to+'"').replaceAll('href="'+from+'/"','href="'+to+'"');
    }
  }
  html=html.replace('<div class="nx-conversation-foot"><span>N</span>','<div class="nx-conversation-foot"><span class="brand-symbol-wrap"><img src="/nexauren-symbol.svg" alt=""></span>');
  if(!html.includes('href="/site-static.css"'))html=html.replace("</head>",'<link rel="stylesheet" href="/site-static.css">\n</head>');
  if(!html.includes('href="/site-enhancements.css"'))html=html.replace("</head>",'<link rel="stylesheet" href="/site-enhancements.css">\n</head>');
  if(!html.includes('src="/site-static.js"'))html=html.replace("</body>",'<script src="/site-static.js" defer></script>\n</body>');
  if(!html.includes('src="/language-sync.js"'))html=html.replace("</body>",'<script src="/language-sync.js" defer></script>\n</body>');
  if(!html.includes('type="module" src="/account.js"')&&!html.includes('src="/apps.js"')&&!html.includes('src="/qr-tools.js"')&&!html.includes('src="/qr-dynamic.js"'))html=html.replace("</body>",'<script type="module" src="/account.js"></script>\n</body>');
  html=html.replace(/<(span|div) class="(?:nxs-brand-mark|ns-brand-mark|app-brand-mark|nxq-brand-mark)">N\.?<\/(span|div)>/g,'<span class="brand-symbol-wrap"><img src="/nexauren-symbol.svg" alt=""></span>');
  await writeFile(path,html,"utf8");
 }
}
await walk(dist);
const routes=[];
async function collect(folder){
 for(const entry of await readdir(folder,{withFileTypes:true})){
  const path=join(folder,entry.name);
  if(entry.isDirectory()){await collect(path);continue;}
  if(!entry.isFile()||!entry.name.endsWith(".html")||path.endsWith("404.html")||path.includes(join("dist","r","index.html")))continue;
  const rel=relative(dist,path).split(sep).join("/");
  let route="/"+rel.replace(/\/index\.html$/,"").replace(/\.html$/,"");
  if(rel==="index.html")route="/";
  routes.push(route.endsWith("/")?route:route+"/");
 }
}
await collect(dist);
const sitemap=[...new Set(routes)].sort().map(route=>"  <url><loc>"+SITE+route+"</loc></url>").join("\n");
await put(join(dist,"sitemap.xml"),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemap+'\n</urlset>\n');
await put(join(dist,"robots.txt"),"User-agent: *\nAllow: /\nDisallow: /account/\nDisallow: /r/\nSitemap: "+SITE+"/sitemap.xml\n");
if(!(await readFile(join(dist,"_redirects"),"utf8").catch(()=> "")).includes("/r/*"))await put(join(dist,"_redirects"),"/r/* /r/index.html 200\n/blog https://www.nexaurenstory.com/ 301\n/blog/* https://www.nexaurenstory.com/ 301\n");
console.log("Built pure HTML/CSS/JavaScript site:",tools.length,"tools,",cats.length,"categories,",routes.length,"routes.");
