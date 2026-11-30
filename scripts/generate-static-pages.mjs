import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const site = "https://nexaurenstory.com";
const catalog = JSON.parse(await readFile("src/data/activeTools.json", "utf8"));
const en = JSON.parse(await readFile("public/translations/en.json", "utf8"));
const ptToolSlugs = new Set([
  "dynamic-qr-code-generator-free",
  "qr-code-generator",
  "wifi-qr-code-generator",
  "qr-code-scanner",
  "uid-generator"
]);
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const english = (value) => en[value] || value;
const localePath = (path, pt) => {
  if (!pt) return path;
  if (path === "/tools" || path === "/tools/") return "/pt/tools/";
  const slug = path.split("/").filter(Boolean).at(-1);
  if (ptToolSlugs.has(slug)) return "/pt/tools/" + slug;
  return path;
};
const org = {
  "@type": "Organization",
  "@id": site + "/#organization",
  "name": "Nexauren Story",
  "url": site + "/",
  "logo": site + "/favicon.svg",
  "sameAs": [
    "https://www.youtube.com/@Nexauren",
    "https://bsky.app/profile/nexauren.bsky.social",
    "https://www.facebook.com/nexaurentech"
  ]
};
function meta({ title, description, canonical, alternate, locale }) {
  const language = locale === "pt" ? "pt-PT" : "en";
  const ogLocale = locale === "pt" ? "pt_PT" : "en_US";
  return `<!doctype html><html lang="${language}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#081936">
<meta name="description" content="${esc(description)}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="en" href="${alternate.en}"><link rel="alternate" hreflang="pt-PT" href="${alternate.pt}"><link rel="alternate" hreflang="x-default" href="${alternate.en}">
<link rel="icon" href="/favicon.png" type="image/png"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/site-static.css">
<meta property="og:type" content="website"><meta property="og:site_name" content="Nexauren Story"><meta property="og:locale" content="${ogLocale}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${site}/og-cover.svg">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${site}/og-cover.svg">
<title>${esc(title)}</title>
<script type="application/ld+json">${JSON.stringify({"@context":"https://schema.org","@graph":[org,{"@type":"WebSite","@id":site+"/#website","name":"Nexauren Story","url":site+"/","inLanguage":["en","pt-PT"],"publisher":{"@id":site+"/#organization"}},{"@type":"WebPage","@id":canonical+"#page","url":canonical,"name":title,"description":description,"inLanguage":language,"publisher":{"@id":site+"/#organization"}},{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":locale==="pt"?"Início":"Home","item":site+(locale==="pt"?"/pt/":"/")},{"@type":"ListItem","position":2,"name":title}]}]})}</script>
</head>`;
}
function header(pt, current, alternateHref) {
  const prefix = pt ? "/pt" : "";
  const text = pt
    ? { home:"Início", tools:"Ferramentas", apps:"Aplicações", about:"Sobre", contact:"Contacto", account:"Conta", lang:"EN", langHref:"/", hreflang:"en" }
    : { home:"Home", tools:"Tools", apps:"Apps", about:"About", contact:"Contact", account:"Account", lang:"PT", langHref:"/pt/", hreflang:"pt-PT" };
  return `<a class="nxs-skip" href="#main">${pt ? "Saltar para o conteúdo" : "Skip to content"}</a>
<div class="nxs-shell"><header class="nxs-header">
<a class="nxs-brand" href="${prefix}/"><span class="nxs-brand-mark">N</span><span>Nexauren <b>Story</b></span></a>
<nav class="nxs-nav" aria-label="${pt?"Navegação principal":"Primary navigation"}">
<a href="${prefix}/" ${current==="home"?'aria-current="page"':""}>${text.home}</a>
<a href="${pt?"/pt/tools/":"/tools/"}" ${current==="tools"?'aria-current="page"':""}>${text.tools}</a>
<a href="${pt?"/pt/apps/":"/apps"}" ${current==="apps"?'aria-current="page"':""}>${text.apps}</a>
<a href="/about">${text.about}</a><a href="/contact">${text.contact}</a></nav>
<button class="nxs-menu-toggle" type="button" data-static-menu-toggle aria-label="${pt?"Abrir menu":"Open menu"}" aria-expanded="false"><i></i><i></i><i></i></button>
<div class="nxs-actions"><a class="nxs-lang" href="${alternateHref || text.langHref}" hreflang="${text.hreflang}" lang="${text.hreflang}">${text.lang}</a><a class="nxs-account" href="/account">${text.account}</a></div>
</header><nav class="nxs-mobile-nav" data-static-mobile-menu aria-label="${pt?"Navegação móvel":"Mobile navigation"}">
<a href="${prefix}/">${text.home}</a><a href="${pt?"/pt/tools/":"/tools/"}">${text.tools}</a><a href="${pt?"/pt/apps/":"/apps"}">${text.apps}</a><a href="/about">${text.about}</a><a href="/contact">${text.contact}</a><a href="/account">${text.account}</a></nav>`;
}
function footer(pt) {
  return `<footer class="nxs-footer"><span>© 2026 Nexauren Story</span><nav><a href="${pt?"/pt/tools/":"/tools/"}">${pt?"Ferramentas":"Tools"}</a><a href="${pt?"/pt/apps/":"/apps"}">${pt?"Aplicações":"Apps"}</a><a href="/about">${pt?"Sobre":"About"}</a><a href="/privacy">${pt?"Privacidade":"Privacy"}</a><a href="/contact">${pt?"Contacto":"Contact"}</a><a href="https://www.nexaurenstory.com/">Nexauren News</a></nav></footer></div><script src="/site-static.js" defer></script></body></html>`;
}
function toolCard(tool, pt) {
  const name = pt ? tool.name : english(tool.name);
  const description = pt ? tool.description : english(tool.description);
  const category = catalog.categories.find((item) => item.id === tool.category);
  const categoryName = pt ? category?.name : english(category?.name || tool.category);
  const href = localePath(tool.path, pt);
  const search = [tool.name, tool.description, english(tool.name), english(tool.description), category?.name, english(category?.name || "")].filter(Boolean).join(" ");
  return `<a class="nxs-tool-card" data-directory-tool data-category="${esc(tool.category)}" data-search-values="${esc(search)}" href="${href}">
<div class="nxs-tool-top"><span class="nxs-tool-icon">${esc(tool.icon || "✦")}</span><span class="nxs-tool-pill">${esc(categoryName)}</span></div>
<h3>${esc(name)}</h3><p>${esc(description)}</p><span class="nxs-tool-open">${pt?"Abrir ferramenta":"Open tool"} →</span></a>`;
}
function directory(pt) {
  const title = pt ? "Ferramentas online | Nexauren Story" : "Free Online Tools | Nexauren Story";
  const description = pt ? "Explora o catálogo de ferramentas online da Nexauren. Pesquisa por tarefa, filtra por categoria e abre cada ferramenta na sua página." : "Explore Nexauren's online tools. Search by task, filter by category and open every tool on its dedicated page.";
  const canonical = site + (pt ? "/pt/tools/" : "/tools");
  const alternate = { en:site+"/tools", pt:site+"/pt/tools/" };
  const pageHeader = pt
    ? { eyebrow:"NEXAUREN / CATÁLOGO", h1:"Encontra o que precisas.", intro:"Pesquisa pelo objetivo ou escolhe uma categoria. Cada ferramenta tem uma página própria com instruções e opções.", search:"O que precisas de fazer?", suggestions:"PESQUISAS POPULARES", all:"Todas", result:"Resultados", clear:"Limpar", reset:"Limpar pesquisa e filtros", empty:"Não encontrámos ferramentas com esses critérios." }
    : { eyebrow:"NEXAUREN / DIRECTORY", h1:"Find what you need.", intro:"Search by goal or choose a category. Every tool has its own page with instructions and options.", search:"What do you need to do?", suggestions:"POPULAR SEARCHES", all:"All", result:"Results", clear:"Clear", reset:"Clear search and filters", empty:"No tools matched your search." };
  const filters = [{id:"all",name:pageHeader.all},...catalog.categories.map(c=>({id:c.id,name:pt?c.name:english(c.name)}))];
  return meta({title,description,canonical,alternate,locale:pt?"pt":"en"}) + `<body>${header(pt,"tools",pt?"/tools":"/pt/tools/")}<main id="main" class="nxs-main">
<section class="nxs-page-hero"><div><span class="nxs-overline">${pageHeader.eyebrow}</span><h1>${pageHeader.h1}</h1><p>${pageHeader.intro}</p></div><div class="nxs-page-art" aria-hidden="true">⌕</div></section>
<section class="nxs-catalog-controls" aria-label="${pt?"Pesquisa e filtros":"Search and filters"}">
<div class="nxs-catalog-search"><span aria-hidden="true">⌕</span><input type="search" data-directory-search placeholder="${pageHeader.search}" aria-label="${pageHeader.search}"><button type="button" data-directory-clear hidden>${pageHeader.clear}</button></div>
<div class="nxs-suggestions"><b>${pageHeader.suggestions}</b><button type="button" data-directory-suggestion="qr code">QR Code</button><button type="button" data-directory-suggestion="pdf">PDF</button><button type="button" data-directory-suggestion="${pt?"imagem":"image"}">${pt?"Imagem":"Image"}</button><button type="button" data-directory-suggestion="uuid">UUID</button></div>
<div class="nxs-filters" role="group" aria-label="${pt?"Filtrar por categoria":"Filter by category"}">${filters.map(f=>`<button class="nxs-filter${f.id==="all"?" is-active":""}" type="button" data-directory-filter="${f.id}" aria-pressed="${f.id==="all"?"true":"false"}">${esc(f.name)}</button>`).join("")}</div></section>
<div class="nxs-results"><div><span class="nxs-overline">${pageHeader.result}</span><h2>${pt?"Todas as ferramentas":"All tools"}</h2></div><span data-directory-count>${catalog.tools.length} ${pt?"ferramentas":"tools"}</span></div>
<div class="nxs-tool-grid" data-directory-grid>${catalog.tools.map(tool=>toolCard(tool,pt)).join("")}</div>
<div class="nxs-empty" data-directory-empty hidden><p>${pageHeader.empty}</p><button type="button" data-directory-reset>${pageHeader.reset}</button></div>
</main>${footer(pt)}`;
}
function categoryPage(category, pt) {
  const name = pt ? category.name : english(category.name);
  const description = pt ? category.description : english(category.description);
  const slug = category.id;
  const title = pt ? name + " | Ferramentas online | Nexauren Story" : name + " | Online Tools | Nexauren Story";
  const desc = pt ? description + " Pesquisa e abre ferramentas desta categoria." : description + " Search and open tools in this category.";
  const canonical = site + (pt ? "/pt/tools/" + slug + "/" : "/tools/" + slug);
  const alternate = { en:site+"/tools/"+slug, pt:site+"/pt/tools/"+slug+"/" };
  const tools = catalog.tools.filter((tool) => tool.category === slug);
  return meta({title,description:desc,canonical,alternate,locale:pt?"pt":"en"}) + `<body>${header(pt,"tools",pt?"/tools/"+slug:"/pt/tools/"+slug+"/")}<main id="main" class="nxs-main">
<section class="nxs-page-hero"><div><span class="nxs-overline">${pt?"CATEGORIA DE FERRAMENTAS":"TOOL CATEGORY"}</span><h1>${esc(name)}</h1><p>${esc(description)}</p></div><div class="nxs-page-art" aria-hidden="true">${esc(category.icon || "✦")}</div></section>
<div class="nxs-results"><div><span class="nxs-overline">${pt?"FERRAMENTAS DISPONÍVEIS":"AVAILABLE TOOLS"}</span><h2>${pt?"Escolhe uma ferramenta":"Choose a tool"}</h2></div><span>${tools.length} ${pt?"ferramentas":"tools"}</span></div>
<div class="nxs-tool-grid">${tools.map(tool=>toolCard(tool,pt)).join("")}</div>
<div class="nxs-note"><b>${pt?"Dica":"Tip"}</b><span>${pt?"Podes voltar ao catálogo para pesquisar noutras categorias.":"Return to the directory to search across other categories."} <a href="${pt?"/pt/tools/":"/tools"}">${pt?"Abrir catálogo":"Open directory"}</a></span></div>
</main>${footer(pt)}`;
}
async function writePage(path, html) {
  const file = join("public", path, "index.html");
  await mkdir(dirname(file), { recursive:true });
  await writeFile(file, html, "utf8");
}
await writePage("tools", directory(false));
await writePage("pt/tools", directory(true));
for (const category of catalog.categories) {
  await writePage("tools/" + category.id, categoryPage(category,false));
  await writePage("pt/tools/" + category.id, categoryPage(category,true));
}
console.log("Generated bilingual tools directory and", catalog.categories.length, "category pages for", catalog.tools.length, "tools.");
