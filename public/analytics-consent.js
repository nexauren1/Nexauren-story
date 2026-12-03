(function () {
  "use strict";
  var measurementId = "G-9026ZTZKZ7";
  var storageKey = "nexauren_analytics_consent";
  var language = document.documentElement.lang || "en";
  var isPortuguese = language.toLowerCase().indexOf("pt") === 0;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    wait_for_update: 500
  });

  function startAnalytics() {
    if (window.__nexaurenAnalyticsStarted) return;
    window.__nexaurenAnalyticsStarted = true;
    window.gtag("consent", "update", { analytics_storage: "granted" });
    window.gtag("js", new Date());
    window.gtag("config", measurementId);
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
    document.head.appendChild(script);
  }

  function showConsentNotice() {
    if (document.getElementById("nx-analytics-consent")) return;
    var notice = document.createElement("aside");
    notice.id = "nx-analytics-consent";
    notice.setAttribute("role", "dialog");
    notice.setAttribute("aria-label", isPortuguese ? "Preferências de análise" : "Analytics preferences");
    notice.style.cssText = "position:fixed;z-index:99999;left:16px;right:16px;bottom:16px;max-width:620px;margin:auto;padding:18px 20px;border:1px solid #d8e2f0;border-radius:16px;background:#fff;color:#17243a;box-shadow:0 12px 40px rgba(5,22,48,.22);font:14px/1.5 system-ui,-apple-system,Segoe UI,sans-serif";
    var message = document.createElement("p");
    message.style.cssText = "margin:0 0 12px";
    message.textContent = isPortuguese
      ? "A Nexauren utiliza estatísticas anónimas de utilização através do Google Analytics para compreender e melhorar o site. Podes aceitar ou recusar estas estatísticas."
      : "Nexauren uses Google Analytics to understand site usage and improve the experience. You can accept or reject analytics.";
    var actions = document.createElement("div");
    actions.style.cssText = "display:flex;flex-wrap:wrap;gap:9px;align-items:center";
    function button(label, primary, handler) {
      var el = document.createElement("button");
      el.type = "button";
      el.textContent = label;
      el.style.cssText = "border:1px solid " + (primary ? "#176de5" : "#cbd5e1") + ";border-radius:9px;padding:9px 14px;font:600 13px system-ui;cursor:pointer;background:" + (primary ? "#176de5" : "#fff") + ";color:" + (primary ? "#fff" : "#17243a");
      el.addEventListener("click", handler);
      actions.appendChild(el);
    }
    button(isPortuguese ? "Aceitar" : "Accept", true, function () {
      try { localStorage.setItem(storageKey, "granted"); } catch (_) {}
      notice.remove();
      startAnalytics();
    });
    button(isPortuguese ? "Recusar" : "Reject", false, function () {
      try { localStorage.setItem(storageKey, "denied"); } catch (_) {}
      notice.remove();
    });
    var policy = document.createElement("a");
    policy.href = isPortuguese ? "/pt/cookies/" : "/cookies/";
    policy.textContent = isPortuguese ? "Política de cookies" : "Cookie policy";
    policy.style.cssText = "color:#176de5;text-decoration:underline;margin-left:auto";
    actions.appendChild(policy);
    notice.appendChild(message);
    notice.appendChild(actions);
    document.body.appendChild(notice);
  }

  var choice = null;
  try { choice = localStorage.getItem(storageKey); } catch (_) {}
  if (choice === "granted") startAnalytics();
  else if (choice !== "denied") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", showConsentNotice);
    else showConsentNotice();
  }
})();