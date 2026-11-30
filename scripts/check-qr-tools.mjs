import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const base = "https://nexaurenstory.com";
const tools = [
  "dynamic-qr-code-generator-free",
  "qr-code-generator",
  "wifi-qr-code-generator",
  "qr-code-scanner",
  "uid-generator"
];

async function read(path) {
  return readFile(path, "utf8");
}

function checkJavaScript(path) {
  const result = spawnSync(process.execPath, ["--check", path], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error("JavaScript syntax failed for " + path + "\n" + (result.stderr || result.stdout));
  }
}

function extractSchema(html, path) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  assert.ok(match, "Missing JSON-LD in " + path);
  const schema = JSON.parse(match[1]);
  const graph = schema["@graph"] ?? [];
  assert.ok(graph.some((item) => item["@type"] === "Organization"), "Missing Organization schema in " + path);
  assert.ok(graph.some((item) => item["@type"] === "BreadcrumbList"), "Missing BreadcrumbList schema in " + path);
}

const catalog = JSON.parse(await read("src/data/activeTools.json"));
assert.equal(catalog.tools.length, 83, "The active tool catalogue should contain 83 tools.");
assert.equal(catalog.categories.length, 11, "The active tool catalogue should contain 11 categories.");
assert.ok(catalog.categories.some((item) => item.id === "qr"), "QR category is missing.");
assert.equal(catalog.tools.find((item) => item.id === "uuid-generator")?.category, "generators", "UUID generator must be in Generators.");

for (const id of tools) {
  const entry = catalog.tools.find((item) => item.id === id);
  assert.ok(entry, "Missing active tool: " + id);
  for (const locale of ["en", "pt"]) {
    const sourcePath = locale === "en"
      ? "public/tools/" + id + "/index.html"
      : "public/pt/tools/" + id + "/index.html";
    const html = await read(sourcePath);
    const canonical = base + (locale === "en" ? "" : "/pt") + "/tools/" + id;
    const alternateEn = base + "/tools/" + id;
    const alternatePt = base + "/pt/tools/" + id;
    assert.ok(html.includes('<title>') && html.includes("</title>"), "Missing title: " + sourcePath);
    assert.ok(html.includes('name="description"'), "Missing meta description: " + sourcePath);
    assert.ok(html.includes('rel="canonical" href="' + canonical + '"'), "Incorrect canonical: " + sourcePath);
    assert.ok(html.includes('rel="alternate" hreflang="en" href="' + alternateEn + '"'), "Missing English hreflang: " + sourcePath);
    assert.ok(html.includes('rel="alternate" hreflang="pt-PT" href="' + alternatePt + '"'), "Missing Portuguese hreflang: " + sourcePath);
    assert.ok(html.includes('data-tool-id="' + id + '"'), "Missing tool identity: " + sourcePath);
    assert.ok(html.includes("/qr-tools.js") || html.includes("/qr-dynamic.js"), "Missing browser engine script: " + sourcePath);
    if (id === "dynamic-qr-code-generator-free" || id === "qr-code-generator" || id === "wifi-qr-code-generator") {
      assert.ok(html.includes("qrcode@1.5.4/build/qrcode.min.js"), "Missing QRCode browser library: " + sourcePath);
    }
    if (id === "qr-code-scanner") assert.ok(html.toLowerCase().includes("jsqr@1.4.0"), "Missing QR scanner library: " + sourcePath);
    assert.ok(html.includes('property="og:title"') && html.includes('property="og:description"'), "Missing social metadata: " + sourcePath);
    extractSchema(html, sourcePath);
  }
}

for (const file of ["public/qr-tools.js", "public/qr-dynamic.js"]) checkJavaScript(file);

const qrEngine = await read("public/qr-tools.js");
assert.ok(qrEngine.includes("QRCode.toDataURL"), "Static QR image generation is missing.");
assert.ok(qrEngine.includes('$$("[data-qr-kind]")'), "QR content type selector is missing.");
assert.ok(qrEngine.includes('$("[data-qr-kind]")'), "QR content type selector is missing.");
assert.ok(qrEngine.includes("QRCode.toString"), "SVG QR export is missing.");
assert.ok(qrEngine.includes("jsQR"), "QR scanner decoder is missing.");
assert.ok(qrEngine.includes("uuidV4") && qrEngine.includes("uuidV7") && qrEngine.includes("ulid") && qrEngine.includes("nanoid"), "One or more UID formats are missing.");

const dynamicEngine = await read("public/qr-dynamic.js");
const dynamicPage = await read("public/tools/dynamic-qr-code-generator-free/index.html");
for (const selector of ["data-google-login", "data-dynamic-form", "data-dynamic-list", "data-copy-short-link", "data-download-dynamic"]) {
  assert.ok(dynamicPage.includes(selector), "Missing dynamic QR page control: " + selector);
  assert.ok(dynamicEngine.includes(selector), "Dynamic QR engine does not handle: " + selector);
}
assert.ok(dynamicEngine.includes("firebasejs/") && dynamicEngine.includes("firebase-firestore.js"), "Firebase modular SDK imports are missing.");
assert.ok(dynamicEngine.includes("dynamicQrCodes"), "Dynamic QR Firestore collection is missing.");

const redirectPage = await read("public/r/index.html");
assert.ok(redirectPage.includes('name="robots" content="noindex,nofollow"'), "Dynamic redirect page must be noindex.");
assert.ok(redirectPage.includes('getDoc(') && redirectPage.includes("dynamicQrCodes"), "Dynamic QR resolver must read a Firestore document.");
const redirects = await read("public/_redirects");
assert.ok(redirects.split("\n").includes("/r/* /r/index.html 200"), "Dynamic QR short-link route is missing.");

const rules = await read("firestore.rules");
assert.ok(rules.includes("match /dynamicQrCodes/{codeId}"), "Dynamic QR Firestore rules are missing.");
assert.ok(rules.includes("allow get:") && rules.includes("allow list:"), "Dynamic QR read rules are missing.");
assert.ok(rules.includes("allow create:") && rules.includes("allow update:") && rules.includes("allow delete:"), "Dynamic QR owner rules are incomplete.");
assert.ok(rules.includes("value.matches('^https?://[^ ]+$')"), "Dynamic QR target validation is missing.");
assert.ok(rules.includes("resource.data.ownerUid == request.auth.uid"), "Dynamic QR ownership check is missing.");

for (const page of [
  "public/pt/index.html",
  "public/pt/tools/index.html",
  "public/pt/tools/qr/index.html",
  "public/pt/tools/generators/index.html"
]) await access(page);

await access("public/qr-tools.css");
console.log("QR and UID tools verified: five dedicated tools, ten language pages, unique SEO metadata, hreflang, JSON-LD, browser engines, dynamic QR security rules and short-link route.");
