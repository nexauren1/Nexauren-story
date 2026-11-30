(() => {
  "use strict";
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const isPortuguese = document.documentElement.lang.toLowerCase().startsWith("pt") || path === "/pt" || path.startsWith("/pt/");
  const locale = isPortuguese ? "pt" : "en";
  const hasAstroLanguageControl = !!document.querySelector("[data-language-select]");
  try {
    if (!hasAstroLanguageControl) localStorage.setItem("nexauren:portal-language", locale);
  } catch {}

  const categories = ["image","pdf","text","audio","converters","generators","calculators","developer","colors","dates","qr"];
  const appSlugs = ["image-tools","pdf-max","qr-studio","archiver","music-player"];
  const qrSlugs = ["dynamic-qr-code-generator-free","qr-code-generator","wifi-qr-code-generator","qr-code-scanner","uid-generator"];

  function localizeHref(anchor) {
    if (!isPortuguese || !anchor || anchor.target || anchor.hasAttribute("download")) return;
    let url;
    try { url = new URL(anchor.href, location.href); } catch { return; }
    if (url.origin !== location.origin || url.pathname.startsWith("/pt/")) return;
    let next = null;
    if (url.pathname === "/apps" || url.pathname === "/apps/") next = "/pt/apps/";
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
})();