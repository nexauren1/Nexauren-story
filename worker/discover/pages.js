const htmlEscape = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
})[char]);

export function renderDiscoverPage(pathname="/discover/",meta={}) {
  const isPortuguese = pathname === "/pt/discover" || pathname.startsWith("/pt/discover/");
  const language = isPortuguese ? "pt" : "en";
  const routePrefix = isPortuguese ? "/pt/discover" : "/discover";
  const canonical = meta.canonical || ("https://nexaurenstory.com" + pathname);
  const defaultTitle = isPortuguese ? "Nexauren Discover — Descobre novas ideias" : "Nexauren Discover — Explore new ideas";
  const defaultDescription = isPortuguese
    ? "Descobre aplicações, ferramentas, produtos, música, arte, projetos e criadores de todo o mundo."
    : "Discover apps, tools, products, music, art, projects and creators from around the world.";
  const title = meta.title || defaultTitle;
  const description = meta.description || defaultDescription;
  const robots = meta.indexable ? "index,follow" : "noindex,nofollow,noarchive";
  const jsonLd = meta.jsonLd
    ? JSON.stringify(meta.jsonLd).replace(/</g,"\\u003c")
    : "";
  const socialImage = meta.image || "https://nexaurenstory.com/discover-social.svg";
  const socialImageAlt = meta.imageAlt || (isPortuguese
    ? title + " — pré-visualização no Nexauren Discover"
    : title + " — preview on Nexauren Discover");
  const initialHtml = meta.initialHtml || `<section class="discover-loading">
    <span class="discover-spinner"></span>
    <p>${isPortuguese?"A preparar o espaço de descoberta…":"Preparing the discovery space…"}</p>
  </section>`;
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#10172c">
<meta name="robots" content="${robots}">
<meta name="description" content="${htmlEscape(description)}">
<meta property="og:title" content="${htmlEscape(title)}">
<meta property="og:description" content="${htmlEscape(description)}">
<meta property="og:site_name" content="Nexauren Discover">
<meta property="og:locale" content="${isPortuguese ? "pt_PT" : "en_US"}">
<meta property="og:type" content="${meta.ogType || "website"}">
<meta property="og:url" content="${htmlEscape(canonical)}">
<meta property="og:image" content="${htmlEscape(socialImage)}">
<meta property="og:image:secure_url" content="${htmlEscape(socialImage)}">
<meta property="og:image:alt" content="${htmlEscape(socialImageAlt)}">
${meta.image ? "" : `<meta property="og:image:type" content="image/svg+xml"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${htmlEscape(title)}">
<meta name="twitter:description" content="${htmlEscape(description)}">
<meta name="twitter:image" content="${htmlEscape(socialImage)}">
<meta name="twitter:image:alt" content="${htmlEscape(socialImageAlt)}">
<link rel="canonical" href="${htmlEscape(canonical)}">
<link rel="alternate" hreflang="en" href="${htmlEscape(meta.alternateEn || canonical)}">
<link rel="alternate" hreflang="pt" href="${htmlEscape(meta.alternatePt || canonical)}">
<link rel="alternate" hreflang="x-default" href="${htmlEscape(meta.alternateEn || canonical)}">
<link rel="icon" href="/nexauren-symbol.svg" type="image/svg+xml">
<link rel="stylesheet" href="/discover/discover.css">
<title>${htmlEscape(title)}</title>
${jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : ""}
</head>
<body>
<div class="discover-shell">
<header class="discover-header">
  <a class="discover-brand" href="${routePrefix}/" aria-label="Nexauren Discover home">
    <span class="discover-brand-mark">N</span>
    <span><strong>NEXAUREN</strong><small>DISCOVER</small></span>
  </a>
  <nav class="discover-nav" aria-label="Primary navigation">
    <a href="${routePrefix}/" data-nav="home">${isPortuguese?"Início":"Home"}</a>
    <a href="${routePrefix}/explore/" data-nav="explore">${isPortuguese?"Pesquisar":"Search"}</a>
    <a href="${routePrefix}/studio/" data-nav="create">${isPortuguese?"Criar":"Create"}</a>
  </nav>
  <div class="discover-header-actions">
    <button class="discover-language" id="discover-theme" type="button" aria-label="Toggle colour theme">☼</button>
    <button class="discover-language" id="discover-language" type="button">${isPortuguese?"PT · EN":"EN · PT"}</button>

  </div>
</header>
<main id="discover-root" data-language="${language}" data-path="${htmlEscape(pathname)}">
${initialHtml}
</main>
<footer class="discover-footer">
  <span>© <span id="discover-year"></span> Nexauren Discover</span>
  <span>Explore. Discover. Create.</span>
  <a href="${routePrefix}/rights/">${isPortuguese?"Direitos e remoção":"Rights & removal"}</a>
  <a href="/privacy/">${isPortuguese?"Privacidade":"Privacy"}</a>
</footer>
</div>
<script type="module" src="/discover/discover.js"></script>
</body>
</html>`;
}
