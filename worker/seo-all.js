import { SEO_MAP as CORE_SEO_MAP } from "./seo-map.js";
import { REVIVED_SEO_MAP } from "./seo-revival.js";

export const SEO_MAP = {
  ...CORE_SEO_MAP,
  version: "2026-12-21",
  categories: {
    ...CORE_SEO_MAP.categories,
    ...REVIVED_SEO_MAP.categories
  },
  tools: {
    ...CORE_SEO_MAP.tools,
    ...REVIVED_SEO_MAP.tools
  }
};
