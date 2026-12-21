import { SEO_MAP as CORE_SEO_MAP } from "./seo-map.js";
import { REVIVED_SEO_MAP } from "./seo-revival.js";
import { MULTILINGUAL_SEO } from "./seo-multilingual.js";

export const SEO_MAP = {
  ...CORE_SEO_MAP,
  version: "2026-12-21",
  directories: { ...MULTILINGUAL_SEO.directories },
  categories: {
    ...CORE_SEO_MAP.categories,
    ...REVIVED_SEO_MAP.categories,
    ...MULTILINGUAL_SEO.categories
  },
  tools: {
    ...CORE_SEO_MAP.tools,
    ...REVIVED_SEO_MAP.tools,
    ...MULTILINGUAL_SEO.tools
  }
};
