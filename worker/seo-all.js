import { SEO_MAP as CORE_SEO_MAP } from "./seo-map.js";
import { REVIVED_SEO_MAP } from "./seo-revival.js";
import { MULTILINGUAL_SEO } from "./seo-multilingual.js";

function mergeLocaleEntries(...sources){
  const merged={};
  for(const source of sources){
    for(const [id,entry] of Object.entries(source||{})){
      merged[id]={...(merged[id]||{}),...(entry||{})};
    }
  }
  return merged;
}

const FAVICON_TOOL_SEO = {
  "favicon-generator": {
    path: "/tools/favicon-generator",
    category: "image",
    en: {
      primary: "free favicon generator online",
      secondary: ["create website favicon", "favicon maker with PNG and SVG"],
      title: "Free Favicon Generator Online | Nexauren",
      h1: "Free Favicon Generator",
      description: "Create a custom website favicon online. Design an icon with initials or symbols, choose colors and shape, then download PNG, SVG, ICO and Apple Touch icons.",
      intro: "Create a recognizable favicon for your website. Customize the initials or symbol, background, colors and shape, preview it live, and download a complete package for your site."
    },
    pt: {
      primary: "criar favicon online grátis",
      secondary: ["gerador de favicon para site", "favicon PNG SVG ICO"],
      title: "Criar Favicon Online Grátis | Nexauren",
      h1: "Criador de Favicon Online Grátis",
      description: "Cria um favicon personalizado para o teu website. Escolhe letras ou símbolos, personaliza as cores e a forma e descarrega PNG, SVG, ICO e ícones Apple.",
      intro: "Cria um ícone reconhecível para o teu website. Personaliza as letras ou o símbolo, as cores e a forma, acompanha a pré-visualização e descarrega um pacote completo."
    }
  }
};

export const SEO_MAP = {
  ...CORE_SEO_MAP,
  version: "2026-12-24",
  directories: { ...(CORE_SEO_MAP.directories||{}), ...MULTILINGUAL_SEO.directories },
  categories: mergeLocaleEntries(CORE_SEO_MAP.categories,REVIVED_SEO_MAP.categories,MULTILINGUAL_SEO.categories),
  tools: mergeLocaleEntries(CORE_SEO_MAP.tools,REVIVED_SEO_MAP.tools,MULTILINGUAL_SEO.tools,FAVICON_TOOL_SEO)
};

const localeDescriptionSuffix = {
  en: " Use this tool in your browser and review the result before downloading.",
  pt: " Utiliza a ferramenta no navegador e verifica o resultado antes de descarregar.",
  es: " Utiliza esta herramienta en el navegador y revisa el resultado antes de descargar.",
  fr: " Utilisez cet outil dans votre navigateur et vérifiez le résultat avant le téléchargement.",
  de: " Nutze das Tool im Browser und prüfe das Ergebnis vor dem Download."
};

function trimAtWord(value, limit) {
  const text = String(value || "").trim();
  if (text.length <= limit) return text;
  const slice = text.slice(0, limit);
  const boundary = slice.lastIndexOf(" ");
  return (slice.slice(0, boundary > 0 ? boundary : limit).replace(/[.,;:!?-]+$/, "").trim()) + ".";
}

function normalizeMetadata(entry, locale) {
  if (!entry) return;
  const suffix = " | Nexauren";
  let title = String(entry.title || "").trim();
  title = title.replace(/\\s*\\|\\s*Nexauren$/i, "").trim();
  const titleMax = 60 - suffix.length;
  if (title.length > titleMax) title = trimAtWord(title, titleMax);
  entry.title = title + suffix;

  const originalDescription = String(entry.description || "").trim();
  let description = originalDescription;
  if (description.length < 70) {
    description = (description + localeDescriptionSuffix[locale]).trim();
  }
  if (description.length > 160) {
    description = trimAtWord(description, 160);
  }
  entry.description = description;
  if (!entry.intro || entry.intro === originalDescription) entry.intro = description;
}

for (const [toolId, tool] of Object.entries(SEO_MAP.tools)) {
  for (const locale of ["en", "pt", "es", "fr", "de"]) {
    normalizeMetadata(tool?.[locale], locale);
  }
}
for (const [categoryId, category] of Object.entries(SEO_MAP.categories)) {
  for (const locale of ["en", "pt", "es", "fr", "de"]) {
    normalizeMetadata(category?.[locale], locale);
  }
}
for (const [locale, directory] of Object.entries(SEO_MAP.directories || {})) {
  normalizeMetadata(directory, locale);
}
