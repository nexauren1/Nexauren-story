(() => {
  "use strict";
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const initialPortuguese = document.documentElement.lang.toLowerCase().startsWith("pt") || path === "/pt" || path.startsWith("/pt/");
  const locale = initialPortuguese ? "pt" : "en";
  const isPortuguese = () => document.documentElement.lang.toLowerCase().startsWith("pt") || location.pathname === "/pt" || location.pathname.startsWith("/pt/");
  const hasAstroLanguageControl = !!document.querySelector("[data-language-select]");
  try {
    if (!hasAstroLanguageControl && !path.startsWith("/r/")) localStorage.setItem("nexauren:portal-language", locale);
  } catch {}

  const categories = ["image","pdf","text","audio","converters","generators","calculators","developer","colors","dates","qr"];
  const appSlugs = ["image-tools","pdf-max","qr-studio","archiver","music-player"];
  const qrSlugs = ["dynamic-qr-code-generator-free","qr-code-generator","wifi-qr-code-generator","qr-code-scanner","uid-generator"];

  function localizeHref(anchor) {
    if (!isPortuguese() || !anchor || anchor.target || anchor.hasAttribute("download")) return;
    let url;
    try { url = new URL(anchor.href, location.href); } catch { return; }
    if (url.origin !== location.origin || url.pathname.startsWith("/pt/")) return;
    let next = null;
    if (url.pathname === "/") next = "/pt/";
    else if (url.pathname === "/apps" || url.pathname === "/apps/") next = "/pt/apps/";
    else if (url.pathname.startsWith("/apps/")) {
      const slug = url.pathname.split("/").filter(Boolean)[1];
      if (appSlugs.includes(slug)) next = "/pt/apps/" + slug;
    } else if (url.pathname === "/tools" || url.pathname === "/tools/") next = "/pt/tools/";
    else if (url.pathname.startsWith("/tools/")) {
      const slug = url.pathname.split("/").filter(Boolean)[1];
      if (categories.includes(slug)) next = "/pt/tools/" + slug + "/";
      else if (qrSlugs.includes(slug)) next = "/pt/tools/" + slug;
    }
    if (next) anchor.href = next + url.search + url.hash;
  }

  document.addEventListener("click", event => {
    const anchor = event.target instanceof Element ? event.target.closest("a") : null;
    if (!anchor) return;
    const hreflang = (anchor.getAttribute("hreflang") || "").toLowerCase();
    if (hreflang === "en" || hreflang === "pt-pt" || hreflang === "pt") {
      try { localStorage.setItem("nexauren:portal-language", hreflang.startsWith("pt") ? "pt" : "en"); } catch {}
      return;
    }
    localizeHref(anchor);
  }, true);

  document.addEventListener("change", event => {
    const select = event.target;
    if (select instanceof HTMLSelectElement && select.matches("[data-language-select]")) {
      try { localStorage.setItem("nexauren:portal-language", select.value === "pt" ? "pt" : "en"); } catch {}
    }
  });
  const consentKey = "nexauren:analytics-consent";
  let consent = null;
  try { consent = localStorage.getItem(consentKey); } catch {}
  let analyticsConfigured = false;
  function activateAnalytics() {
    if (analyticsConfigured || typeof window.gtag !== "function") return;
    analyticsConfigured = true;
    window.gtag("consent", "update", { analytics_storage: "granted" });
    window.gtag("js", new Date());
    window.gtag("config", window.NEXAUREN_GA_ID || "G-9026ZTZKZ7", { anonymize_ip: true });
  }
  if (consent === "accepted") activateAnalytics();
  if (consent !== "accepted" && consent !== "rejected") {
    const portuguese = document.documentElement.lang.toLowerCase().startsWith("pt");
    const banner = document.createElement("section");
    banner.className = "nx-consent-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", portuguese ? "Preferências de análise" : "Analytics preferences");
    const copy = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = portuguese ? "Ajuda-nos a melhorar a Nexauren" : "Help us improve Nexauren";
    const paragraph = document.createElement("p");
    paragraph.textContent = portuguese
      ? "Podemos utilizar o Google Analytics para compreender, de forma agregada, como o site é utilizado. A medição fica desativada até dares autorização."
      : "We use Google Analytics to understand how the site is used. Analytics stays disabled unless you choose to allow it.";
    copy.append(title, paragraph);
    const actions = document.createElement("div");
    actions.className = "nx-consent-actions";
    const reject = document.createElement("button");
    reject.type = "button";
    reject.textContent = portuguese ? "Só necessário" : "Necessary only";
    const accept = document.createElement("button");
    accept.type = "button";
    accept.dataset.accept = "true";
    accept.textContent = portuguese ? "Permitir análise" : "Allow analytics";
    function save(value) {
      try { localStorage.setItem(consentKey, value); } catch {}
      if (value === "accepted") activateAnalytics();
      else if (typeof window.gtag === "function") window.gtag("consent", "update", { analytics_storage: "denied" });
      banner.remove();
    }
    reject.addEventListener("click", () => save("rejected"));
    accept.addEventListener("click", () => save("accepted"));
    actions.append(reject, accept);
    banner.append(copy, actions);
    document.body.append(banner);
  }
})();
