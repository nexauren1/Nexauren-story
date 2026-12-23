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
  version: "2026-12-23",
  directories: { ...(CORE_SEO_MAP.directories||{}), ...MULTILINGUAL_SEO.directories },
  categories: mergeLocaleEntries(CORE_SEO_MAP.categories,REVIVED_SEO_MAP.categories,MULTILINGUAL_SEO.categories),
  tools: mergeLocaleEntries(CORE_SEO_MAP.tools,REVIVED_SEO_MAP.tools,MULTILINGUAL_SEO.tools,FAVICON_TOOL_SEO)
};
