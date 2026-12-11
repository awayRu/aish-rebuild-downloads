"use strict";

(() => {
  const root = document.documentElement;
  const staticTheme = root.dataset.staticAppearance;
  const key = "aish-appearance";
  const valid = (value) => value === "modern" || value === "classic";
  const url = new URL(location.href);
  const requested = url.searchParams.get("appearance");
  let stored;
  try { stored = localStorage.getItem(key); } catch { /* Storage may be disabled. */ }
  let appearance = valid(requested) ? requested : valid(stored) ? stored : staticTheme || "modern";

  function remember(value) {
    try { localStorage.setItem(key, value); } catch { /* The current page can still switch. */ }
  }

  if (valid(requested)) remember(appearance);
  function staticPath(theme) {
    const page = url.pathname.replace(/^\/classic(?=\/|$)/, "") || "/";
    return (theme === "classic" ? "/classic" : "") + page;
  }

  if (staticTheme && appearance !== staticTheme) {
    url.pathname = staticPath(appearance);
    location.replace(url.href);
    return;
  }
  if (valid(requested)) {
    url.searchParams.delete("appearance");
    history.replaceState(history.state, "", url.href);
  }

  function applyStyles() {
    root.dataset.appearance = appearance;
    document.querySelectorAll("[data-appearance-styles]").forEach((sheet) => {
      sheet.media = sheet.dataset.appearanceStyles === appearance ? "all" : "not all";
    });
  }

  function syncControls() {
    document.querySelectorAll("[data-appearance-choice]").forEach((option) => {
      if (option.dataset.appearanceChoice === appearance) option.setAttribute("aria-current", "true");
      else option.removeAttribute("aria-current");
    });
    document.querySelectorAll("a[href]").forEach((link) => {
      const target = new URL(link.href, location.href);
      const localPreview = target.hostname === "127.0.0.1" && location.hostname === "127.0.0.1";
      if (target.origin !== location.origin && (localPreview ||
          ["aishr.cc", "app.aishr.cc", "109.69.63.126"].includes(target.hostname))) {
        target.searchParams.set("appearance", appearance);
        link.href = target.href;
      }
    });
  }

  applyStyles();
  document.addEventListener("DOMContentLoaded", () => {
    applyStyles();
    syncControls();
  });
  document.addEventListener("click", (event) => {
    const choice = event.target instanceof Element && event.target.closest("[data-appearance-choice]");
    if (!choice || !valid(choice.dataset.appearanceChoice) || event.defaultPrevented ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const next = choice.dataset.appearanceChoice;
    remember(next);
    if (staticTheme && next !== appearance) {
      const target = new URL(location.href);
      target.pathname = staticPath(next);
      target.searchParams.set("appearance", next);
      location.assign(target.href);
      return;
    }
    appearance = next;
    applyStyles();
    syncControls();
    const picker = choice.closest("details");
    picker.open = false;
    picker.querySelector("summary").focus();
  });
})();
