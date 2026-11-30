(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const toggle = target.closest("[data-static-menu-toggle]");
    if (toggle) {
      const menu = $("[data-static-mobile-menu]");
      const isOpen = menu?.classList.toggle("is-open") ?? false;
      toggle.setAttribute("aria-expanded", String(isOpen));
      const portuguese = document.documentElement.lang === "pt-PT";
      toggle.setAttribute("aria-label", isOpen ? (portuguese ? "Fechar menu" : "Close menu") : (portuguese ? "Abrir menu" : "Open menu"));
      return;
    }
    const mobileLink = target.closest("[data-static-mobile-menu] a");
    if (mobileLink) {
      $("[data-static-mobile-menu]")?.classList.remove("is-open");
      $("[data-static-menu-toggle]")?.setAttribute("aria-expanded", "false");
    }
  });

  const input = $("[data-directory-search]");
  const clear = $("[data-directory-clear]");
  const cards = $$("[data-directory-tool]");
  const filters = $$("[data-directory-filter]");
  const count = $("[data-directory-count]");
  const empty = $("[data-directory-empty]");
  const reset = $("[data-directory-reset]");
  const quickSearch = $$("[data-directory-suggestion]");
  const params = new URLSearchParams(location.search);
  let activeCategory = params.get("category") || "all";

  function normalize(value) {
    return String(value || "")
      .toLocaleLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function updateUrl() {
    const url = new URL(location.href);
    const query = input?.value.trim() || "";
    if (query) url.searchParams.set("q", query);
    else url.searchParams.delete("q");
    if (activeCategory !== "all") url.searchParams.set("category", activeCategory);
    else url.searchParams.delete("category");
    history.replaceState({}, "", url.pathname + url.search + url.hash);
  }

  function filterDirectory(shouldUpdateUrl = false) {
    const query = normalize(input?.value || "");
    const terms = query ? query.split(" ").filter(Boolean) : [];
    let visible = 0;
    for (const card of cards) {
      const categoryMatch = activeCategory === "all" || card.dataset.category === activeCategory;
      const searchText = normalize(card.dataset.searchValues || card.textContent);
      const searchMatch = !terms.length || terms.every((term) => searchText.includes(term));
      const show = categoryMatch && searchMatch;
      card.hidden = !show;
      if (show) visible++;
    }
    if (count) count.textContent = visible + (document.documentElement.lang === "pt-PT" ? (visible === 1 ? " ferramenta" : " ferramentas") : (visible === 1 ? " tool" : " tools"));
    if (empty) empty.hidden = visible > 0;
    if (clear) clear.hidden = !query;
    if (shouldUpdateUrl) updateUrl();
  }

  if (input && cards.length) {
    input.value = params.get("q") || "";
    const knownCategories = filters.map((button) => button.dataset.directoryFilter);
    if (!knownCategories.includes(activeCategory)) activeCategory = "all";
    for (const button of filters) {
      const active = button.dataset.directoryFilter === activeCategory;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
      button.addEventListener("click", () => {
        activeCategory = button.dataset.directoryFilter || "all";
        for (const item of filters) {
          const selected = item === button;
          item.classList.toggle("is-active", selected);
          item.setAttribute("aria-pressed", String(selected));
        }
        filterDirectory(true);
      });
    }
    input.addEventListener("input", () => filterDirectory(true));
    clear?.addEventListener("click", () => {
      input.value = "";
      input.focus();
      filterDirectory(true);
    });
    for (const button of quickSearch) {
      button.addEventListener("click", () => {
        input.value = button.dataset.directorySuggestion || "";
        filterDirectory(true);
        input.focus();
      });
    }
    reset?.addEventListener("click", () => {
      input.value = "";
      activeCategory = "all";
      for (const button of filters) {
        const active = button.dataset.directoryFilter === "all";
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      }
      filterDirectory(true);
      input.focus();
    });
    document.addEventListener("keydown", (event) => {
      const target = event.target;
      const typing = target instanceof HTMLElement && (target.isContentEditable || ["INPUT","TEXTAREA","SELECT"].includes(target.tagName));
      if (event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        input.focus();
      }
      if (event.key === "Escape" && target === input && input.value) {
        input.value = "";
        filterDirectory(true);
      }
    });
    filterDirectory();
  }
})();