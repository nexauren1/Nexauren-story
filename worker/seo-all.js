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

export const SEO_MAP = {
  ...CORE_SEO_MAP,
  version: "2026-12-21",
  directories: { ...(CORE_SEO_MAP.directories||{}), ...MULTILINGUAL_SEO.directories },
  categories: mergeLocaleEntries(CORE_SEO_MAP.categories,REVIVED_SEO_MAP.categories,MULTILINGUAL_SEO.categories),
  tools: mergeLocaleEntries(CORE_SEO_MAP.tools,REVIVED_SEO_MAP.tools,MULTILINGUAL_SEO.tools)
};
