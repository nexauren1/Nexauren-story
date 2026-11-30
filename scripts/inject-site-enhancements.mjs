import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = "dist";
const measurementId = "G-9026ZTZKZ7";
const tag = `<script async src="https://www.googletagmanager.com/gtag/js?id=${measurementId}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    wait_for_update: 500
  });
  gtag('js', new Date());
  gtag('config', '${measurementId}', { anonymize_ip: true });
</script>`;
let updated = 0;
async function walk(folder) {
  let entries;
  try { entries = await readdir(folder, { withFileTypes: true }); }
  catch { return; }
  for (const entry of entries) {
    const file = join(folder, entry.name);
    if (entry.isDirectory()) { await walk(file); continue; }
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".html")) continue;
    let html = await readFile(file, "utf8");
    const original = html;
    if (!html.includes(measurementId)) {
      if (!html.includes("</head>")) throw new Error("Missing </head> in " + file);
      html = html.replace("</head>", tag + "\n</head>");
    }
    if (!html.includes('href="/site-enhancements.css"')) {
      html = html.replace("</head>", '<link rel="stylesheet" href="/site-enhancements.css">\n</head>');
    }
    if (!html.includes('src="/language-sync.js"')) {
      if (!html.includes("</body>")) throw new Error("Missing </body> in " + file);
      html = html.replace("</body>", '<script src="/language-sync.js" defer></script>\n</body>');
    }
    if (html !== original) {
      await writeFile(file, html, "utf8");
      updated++;
    }
  }
}
await walk(root);
console.log("Site-wide enhancements injected into", updated, "HTML pages. Google Analytics:", measurementId);
