import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const base = "https://nexaurenstory.com";
const apps = ["image-tools", "pdf-max", "qr-studio", "archiver", "music-player"];

async function read(path) { return readFile(path, "utf8"); }

function checkJavaScript(path) {
  const result = spawnSync(process.execPath, ["--check", path], { encoding: "utf8" });
  if (result.status !== 0) throw new Error("JavaScript syntax failed for " + path + "\n" + (result.stderr || result.stdout));
}

function structuredData(html, path) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  assert.ok(match, "Missing JSON-LD: " + path);
  const graph = JSON.parse(match[1])["@graph"] ?? [];
  assert.ok(graph.some((item) => item["@type"] === "Organization"), "Missing Organization: " + path);
  assert.ok(graph.some((item) => item["@type"] === "SoftwareApplication"), "Missing SoftwareApplication: " + path);
  assert.ok(graph.some((item) => item["@type"] === "BreadcrumbList"), "Missing BreadcrumbList: " + path);
}

for (const slug of apps) {
  for (const locale of ["en", "pt"]) {
    const path = locale === "en" ? "public/apps/" + slug + "/index.html" : "public/pt/apps/" + slug + "/index.html";
    const html = await read(path);
    const canonical = base + (locale === "en" ? "" : "/pt") + "/apps/" + slug;
    assert.ok(html.includes("<title>") && html.includes("</title>"), "Missing app title: " + path);
    assert.ok(html.includes('name="description"'), "Missing app description: " + path);
    assert.ok(html.includes('rel="canonical" href="' + canonical + '"'), "Incorrect app canonical: " + path);
    assert.ok(html.includes('rel="alternate" hreflang="en" href="' + base + "/apps/" + slug + '"'), "Missing English hreflang: " + path);
    assert.ok(html.includes('rel="alternate" hreflang="pt-PT" href="' + base + "/pt/apps/" + slug + '"'), "Missing Portuguese hreflang: " + path);
    assert.ok(html.includes('data-app-id="' + slug + '"'), "Missing app ID: " + path);
    assert.ok(html.includes('data-app-status') && html.includes('data-app-download'), "Missing live availability controls: " + path);
    assert.ok(html.includes("/apps.js"), "Missing app availability script: " + path);
    structuredData(html, path);
  }
}

for (const path of ["public/pt/apps/index.html", "public/apps.js", "public/app-detail.css"]) await access(path);
checkJavaScript("public/apps.js");

const engine = await read("public/apps.js");
assert.ok(engine.includes('collection(db, "storeApps")') || engine.includes('doc(db, "storeApps"'), "Store lookup is missing.");
assert.ok(engine.includes('path.endsWith(".apk")'), "Direct APK extension check is missing.");
assert.ok(engine.includes('host === "nexaurenstory.com"') && engine.includes('host === "www.nexaurenstory.com"'), "Nexauren host allowlist is missing.");
assert.ok(engine.includes('host === "github.com"') && engine.includes('nexauren1'), "Nexauren GitHub release allowlist is missing.");
assert.ok(engine.includes('host === "firebasestorage.googleapis.com"'), "Firebase Storage allowlist is missing.");
assert.ok(engine.includes('host === "apkpure.com"'), "Third-party APKPure block is missing.");

const store = await read("src/components/StoreCatalog.tsx");
for (const slug of apps) assert.ok(store.includes('href={"/apps/" + app.slug}'), "Store cards are missing individual product links.");
const home = await read("src/pages/index.astro");
assert.ok(home.includes('href={"/apps/" + app.slug}'), "Homepage app cards must use individual product links.");
const listSchema = await read("src/pages/apps.astro");
assert.ok(listSchema.includes('"url": "https://nexaurenstory.com/apps/" + app.slug'), "Nexauren Store ItemList must use individual product URLs.");

console.log("Nexauren app pages verified: five individual Android product pages in English and Portuguese, SoftwareApplication schema, hreflang, product metadata and first-party APK allowlist.");
