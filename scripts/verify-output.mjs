import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const site = "https://nexaurenstory.com";
const active = JSON.parse(await readFile("src/data/activeTools.json", "utf8"));
const sitemap = await readFile("dist/sitemap.xml", "utf8");
const robots = await readFile("dist/robots.txt", "utf8");
const redirects = await readFile("dist/_redirects", "utf8");
const toolsPage = await readFile("dist/tools/index.html", "utf8");
const categoryPages = new Map();
const errors = [];
const htmlFiles = [];
async function collectHtml(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) await collectHtml(path);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".html")) htmlFiles.push(path);
  }
}
await collectHtml("dist");
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  if (!html.includes("G-9026ZTZKZ7")) errors.push("Google Analytics ausente: " + file);
  if (!html.includes('src="/language-sync.js"')) errors.push("Sincronização de idioma ausente: " + file);
  if (!html.includes('href="/site-enhancements.css"')) errors.push("Estilos globais ausentes: " + file);
}

const homePage = await readFile("dist/index.html", "utf8");
const portugueseHomePage = await readFile("dist/pt/index.html", "utf8");
if (!homePage.includes('<title>Nexauren Story | A practical digital platform</title>')) errors.push("A página inicial inglesa não usa o título visitante-primeiro esperado.");
if (!homePage.includes('<h1>Hello. What would you like to <em>do today?</em></h1>')) errors.push("A página inicial inglesa não apresenta a saudação visitante-primeiro.");
if (!homePage.includes('class="nx-home-prompt"') || !homePage.includes('action="/tools/"')) errors.push("A página inicial inglesa deve orientar o visitante através do campo de objetivo.");
if (homePage.includes("Ferramentas digitais. Mais possibilidades.")) errors.push("A página inicial antiga ainda está presente na saída inglesa.");
if (!portugueseHomePage.includes('<title>Nexauren Story | Plataforma digital para tarefas e tecnologia</title>')) errors.push("A página inicial portuguesa não usa o título visitante-primeiro esperado.");
if (!portugueseHomePage.includes('<h1>Olá. O que gostarias de <em>fazer hoje?</em></h1>')) errors.push("A página inicial portuguesa não apresenta a saudação visitante-primeiro.");
if (!portugueseHomePage.includes('class="nx-home-prompt"') || !portugueseHomePage.includes('action="/pt/tools/"')) errors.push("A página inicial portuguesa deve orientar o visitante através do campo de objetivo.");
if (portugueseHomePage.includes("Ferramentas digitais. Mais possibilidades.")) errors.push("A página inicial antiga ainda está presente na saída portuguesa.");
const notFoundPage = await readFile("dist/404.html", "utf8");
if (!notFoundPage.includes('name="robots" content="noindex,nofollow"')) errors.push("Página 404 deve permanecer fora dos resultados de pesquisa.");
if (sitemap.includes(site + "/404")) errors.push("Página 404 não deve aparecer no sitemap.");
const adsTxt = await readFile("dist/ads.txt", "utf8");
const adsPublisherLine = "google.com, pub-2381605116846917, DIRECT, f08c47fec0942fa0";
const faviconPng = await readFile("dist/favicon.png");
if (faviconPng.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
  errors.push("Favicon PNG ausente ou inválido.");
}
if (!adsTxt.split("\n").includes(adsPublisherLine)) {
  errors.push("ads.txt não contém a autorização do publicador AdSense configurado.");
}
if (!homePage.includes('href="/favicon.png"')) {
  errors.push("Favicon PNG não está ligado no cabeçalho do site.");
}
if (!homePage.includes('href="https://www.nexaurenstory.com/"')) errors.push("A página inicial não liga ao domínio actual do Nexauren News.");
if (!homePage.includes('content="https://nexaurenstory.com/og-cover.svg"')) {
  errors.push("Imagem social não aponta para a imagem de partilha da Nexauren.");
}
const adsScriptMarker = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";
const adsScriptCount = homePage.split(adsScriptMarker).length - 1;
if (adsScriptCount !== 1) {
  errors.push("O código AdSense deve aparecer exactamente uma vez na página inicial; encontrado: " + adsScriptCount);
}

function readStructuredData(html, route) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  if (!match) {
    errors.push("JSON-LD em falta: " + route);
    return null;
  }
  try { return JSON.parse(match[1]); }
  catch {
    errors.push("JSON-LD inválido: " + route);
    return null;
  }
}

function verifyOrganization(html, route) {
  const data = readStructuredData(html, route);
  if (!data) return;
  const graph = data["@graph"] ?? [];
  const organization = graph.find((item) => item["@type"] === "Organization");
  if (!organization) {
    errors.push("Organization schema em falta: " + route);
    return;
  }
  for (const social of [
    "https://www.youtube.com/@Nexauren",
    "https://bsky.app/profile/nexauren.bsky.social",
    "https://www.facebook.com/nexaurentech"
  ]) {
    if (!(organization.sameAs ?? []).includes(social)) {
      errors.push("Perfil social ausente do Organization schema: " + social);
    }
  }
}

function verifyBreadcrumb(html, route) {
  const data = readStructuredData(html, route);
  if (!data) return;
  const breadcrumb = (data["@graph"] ?? []).find((item) => item["@type"] === "BreadcrumbList");
  if (!breadcrumb) {
    errors.push("BreadcrumbList em falta: " + route);
    return;
  }
  const items = breadcrumb.itemListElement ?? [];
  if (items.length < 2) errors.push("BreadcrumbList tem menos de dois níveis: " + route);
  items.forEach((item, index) => {
    if (item.position !== index + 1 || !item.name) {
      errors.push("BreadcrumbList com posição ou nome inválido: " + route);
    }
    if (index < items.length - 1 && !item.item) {
      errors.push("Breadcrumb intermédio sem URL: " + route);
    }
  });
}

verifyOrganization(toolsPage, "/tools");
verifyBreadcrumb(toolsPage, "/tools");
const searchCards = (toolsPage.match(/data-search-values=/g) ?? []).length;
if (searchCards !== active.tools.length) {
  errors.push("Índice de pesquisa bilingue incompleto: " + searchCards + "/" + active.tools.length);
}

for (const category of active.categories) {
  const output = join("dist", "tools", category.id, "index.html");
  try {
    const html = await readFile(output, "utf8");
    categoryPages.set(category.id, html);
    verifyOrganization(html, "/tools/" + category.id);
    verifyBreadcrumb(html, "/tools/" + category.id);
    if (!toolsPage.includes('data-directory-filter="' + category.id + '"')) {
      errors.push("Filtro de categoria ausente no diretório estático: " + category.id);
    }
    const portugueseCategory = join("dist", "pt", "tools", category.id, "index.html");
    try {
      const ptHtml = await readFile(portugueseCategory, "utf8");
      verifyOrganization(ptHtml, "/pt/tools/" + category.id);
      verifyBreadcrumb(ptHtml, "/pt/tools/" + category.id);
    } catch {
      errors.push("Página de categoria em português não foi gerada: /pt/tools/" + category.id);
    }
  } catch {
    errors.push("Página de categoria não foi gerada: /tools/" + category.id);
  }
}

for (const tool of active.tools) {
  const output = join("dist", tool.path.replace(/^\/+/, ""), "index.html");
  try {
    const html = await readFile(output, "utf8");
    if (!html.includes("<title>") || (!html.includes('data-tool-id="' + tool.id + '"') && !html.includes(tool.name))) {
      errors.push("Página sem título/conteúdo esperado: " + tool.path);
    }
    if (html.includes('data-tool-id="' + tool.id + '"') && (!html.includes('rel="alternate" hreflang="en"') || !html.includes('rel="alternate" hreflang="pt-PT"'))) {
      errors.push("Página HTML bilingue sem ligações hreflang: " + tool.path);
    }
    verifyOrganization(html, tool.path);
    verifyBreadcrumb(html, tool.path);
    const canonicalToolPath = "/" + tool.path.split("/").filter(Boolean).join("/");
    if (!sitemap.includes(site + canonicalToolPath)) {
      errors.push("Página ausente no sitemap: " + tool.path);
    }
    if (!toolsPage.includes('href="' + tool.path + '"')) {
      errors.push("Ferramenta ausente do diretório principal: " + tool.path);
    }
    const categoryHtml = categoryPages.get(tool.category);
    if (!categoryHtml || !categoryHtml.includes('href="' + tool.path + '"')) {
      errors.push("Ferramenta ausente da página da categoria " + tool.category + ": " + tool.path);
    }
  } catch {
    errors.push("Página de ferramenta não foi gerada: " + tool.path);
  }
}

if (!redirects.includes("/blog https://www.nexaurenstory.com/ 301")) errors.push("Redirect permanente /blog para o domínio actual do Nexauren News ausente.");
if (!redirects.includes("/blog/* https://www.nexaurenstory.com/ 301")) errors.push("Redirect dos artigos antigos para o domínio actual do Nexauren News ausente.");

const appSlugs = ["image-tools", "pdf-max", "qr-studio", "archiver", "music-player"];
for (const slug of appSlugs) {
  for (const localePath of ["/apps/" + slug, "/pt/apps/" + slug]) {
    const filePath = join("dist", localePath.replace(/^\/+/, ""), "index.html");
    try {
      const html = await readFile(filePath, "utf8");
      if (!html.includes("<title>") || !html.includes("SoftwareApplication")) {
        errors.push("Página de produto sem título/dados SoftwareApplication: " + localePath);
      }
      const canonical = site + localePath;
      if (!html.includes('rel="canonical" href="' + canonical + '"')) {
        errors.push("Canonical da aplicação incorrecto: " + localePath);
      }
      if (!html.includes('hreflang="en"') || !html.includes('hreflang="pt-PT"')) {
        errors.push("Página de aplicação sem hreflang: " + localePath);
      }
      if (!sitemap.includes(canonical)) {
        errors.push("Página de aplicação ausente do sitemap: " + localePath);
      }
    } catch {
      errors.push("Página de aplicação não foi gerada: " + localePath);
    }
  }
}

for (const route of ["/about", "/contact"]) {
  if (!sitemap.includes(site + route)) errors.push("Página institucional ausente do sitemap: " + route);
}
if (sitemap.includes("/nexauren-control")) errors.push("O painel privado apareceu no sitemap.");
if (!robots.includes("Disallow: /nexauren-control")) errors.push("robots.txt não bloqueia o painel privado.");
if (!robots.includes("Sitemap: " + site + "/sitemap.xml")) errors.push("robots.txt não referencia o sitemap correcto.");

if (errors.length) {
  console.error("Verificação do site falhou:");
  for (const error of [...new Set(errors)]) console.error(" - " + error);
  process.exit(1);
}
console.log("Google Analytics e sincronização de idioma verificados em", htmlFiles.length, "páginas HTML.");
console.log("Pesquisa bilingue verificada: " + searchCards + " ferramentas no diretório.");
console.log("BreadcrumbList e Organization schema válidos em " + (active.categories.length + active.tools.length + 1) + " páginas de navegação.");
console.log("Ferramentas verificadas: " + active.tools.length + " páginas dedicadas, com presença no diretório, categoria e sitemap.");
console.log("SEO verificado: sitemap, robots.txt, painel privado, perfis oficiais e encaminhamento externo do blog.");
