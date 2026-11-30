import { readFile } from "node:fs/promises";
const pkg=JSON.parse(await readFile("package.json","utf8"));
if(pkg.dependencies&&Object.keys(pkg.dependencies).length)throw new Error("Unexpected website runtime dependencies.");
if(pkg.devDependencies&&Object.keys(pkg.devDependencies).some(x=>/astro|react|tailwind|typescript/i.test(x)))throw new Error("Astro, React, Tailwind or TypeScript remains in website dependencies.");
const active=JSON.parse(await readFile("data/activeTools.json","utf8"));
if(active.tools.length!==83)throw new Error("Expected 83 active tools, found "+active.tools.length);
const ids=new Set();
for(const tool of active.tools){if(ids.has(tool.id))throw new Error("Duplicate tool id "+tool.id);ids.add(tool.id);if(!tool.path.startsWith("/tools/"))throw new Error("Invalid tool path "+tool.path);}
for(const path of ["public/index.html","public/pt/index.html","public/site-static.css","public/site-static.js","public/tools-engine.js","public/account.js","scripts/build.mjs"])await readFile(path);
console.log("Source check passed:",active.tools.length,"tools and no Astro/React/Tailwind website runtime.");
