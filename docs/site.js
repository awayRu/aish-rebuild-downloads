const isAndroid = /android/i.test(navigator.userAgentData?.platform || navigator.userAgent);
const gallery = document.querySelector(".gallery");
if (gallery) setupGallery(gallery);
if (isAndroid) {
  const downloads = document.querySelector(".platforms");
  const android = downloads?.querySelector("#download-android");
  if (android) downloads.prepend(android);
}

function setupGallery(section) {
  const picker = section.querySelector(".gallery-picker");
  const tabs = Array.from(picker.querySelectorAll("button"));
  const panels = tabs.map(tab => document.getElementById(tab.dataset.panel));
  const dialog = section.querySelector("dialog");
  const view = dialog.querySelector(".view");
  const ratio = dialog.querySelector(".ratio");
  const position = dialog.querySelector(".position");
  let current = 0;
  let preview = 0;
  const share = document.createElement("button");
  share.type = "button";
  share.className = "share-screen";
  const status = document.createElement("span");
  status.className = "share-result";
  status.setAttribute("role", "status");
  const manual = document.createElement("input");
  manual.type = "text";
  manual.readOnly = true;
  manual.className = "share-address";
  manual.setAttribute("aria-label", "Ссылка на выбранный экран");
  manual.addEventListener("focus", () => manual.select());
  const screenUrl = index => new URL("./#" + panels[index].id, location.href);
  const fromHash = () => panels.findIndex(panel => panel.id === location.hash.slice(1));
  share.addEventListener("click", async () => {
    const index = current;
    const url = screenUrl(index).href;
    try {
      await navigator.clipboard.writeText(url);
      if (current === index) {
        manual.hidden = true;
        status.textContent = "Ссылка скопирована";
      }
    } catch {
      if (current !== index) return;
      manual.value = url;
      manual.hidden = false;
      status.textContent = "Скопируйте выделенную ссылку";
      manual.focus({preventScroll:true});
      manual.select();
    }
  });

  // A hidden template keeps inactive screenshots out of the initial download.
  function showPanel(index, moveFocus = false, remember = false) {
    if (!panels[index]) return;
    current = index;
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    const template = panels[index].querySelector("template");
    if (template) {
      const button = template.content.querySelector(".zoom");
      button.addEventListener("click", () => {
        showPreview(index);
        dialog.showModal();
      });
      template.replaceWith(button);
    }
    share.textContent = "Ссылка на экран";
    share.setAttribute("aria-label", "Ссылка на экран «" + tabs[index].textContent + "»");
    status.textContent = "";
    manual.hidden = true;
    panels[index].firstElementChild.append(share, status, manual);
    if (remember && fromHash() !== -1 && fromHash() !== index) {
      history.replaceState(history.state, "", "#" + panels[index].id);
    }
    if (moveFocus) tabs[index].focus();
  }

  function showPreview(index) {
    preview = (index + tabs.length) % tabs.length;
    const source = panels[preview];
    const image = (source.querySelector("template")?.content || source).querySelector("img").cloneNode();
    image.loading = "eager";
    position.textContent = (preview + 1) + " / " + tabs.length;
    position.setAttribute("aria-label", tabs[preview].textContent + ", " + position.textContent);
    view.classList.remove("actual");
    ratio.setAttribute("aria-pressed", "false");
    view.replaceChildren(image);
    view.scrollTo(0, 0);
  }

  picker.setAttribute("role", "tablist");
  picker.setAttribute("aria-label", "Экраны Aish Rebuild");
  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    tab.addEventListener("click", () => showPanel(index, false, true));
    tab.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const destinations = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      if (Object.hasOwn(destinations, event.key)) {
        event.preventDefault();
        showPanel(destinations[event.key], true, true);
      }
    });
  });
  const start = isAndroid ? (matchMedia("(min-width: 720px)").matches ? "tablet" : "android") : "windows";
  const defaultIndex = tabs.findIndex(tab => tab.dataset.panel === "screen-" + start);
  const reveal = () => {
    const index = fromHash();
    if (index >= 0) {
      showPanel(index);
      section.scrollIntoView({block:"start"});
    }
  };
  showPanel(fromHash() >= 0 ? fromHash() : defaultIndex);
  section.classList.add("is-enhanced");
  picker.hidden = false;
  window.addEventListener("hashchange", reveal);
  if (fromHash() >= 0) window.addEventListener("load", reveal, {once:true});
  dialog.querySelectorAll("[data-step]").forEach(button => {
    button.addEventListener("click", () => showPreview(preview + Number(button.dataset.step)));
  });
  dialog.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || view.classList.contains("actual")) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showPreview(preview + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });
  let swipe;
  view.addEventListener("touchstart", event => {
    swipe = event.touches.length === 1 && !view.classList.contains("actual") ? event.touches[0] : null;
  }, {passive:true});
  view.addEventListener("touchcancel", () => {swipe = null}, {passive:true});
  view.addEventListener("touchend", event => {
    const startPoint = swipe;
    swipe = null;
    if (!startPoint || event.touches.length || view.classList.contains("actual") ||
        (window.visualViewport?.scale || 1) > 1) return;
    const dx = event.changedTouches[0].clientX - startPoint.clientX;
    const dy = event.changedTouches[0].clientY - startPoint.clientY;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy)*1.5) showPreview(preview + (dx > 0 ? -1 : 1));
  }, {passive:true});
  ratio.addEventListener("click", () => {
    ratio.setAttribute("aria-pressed", String(view.classList.toggle("actual")));
    view.scrollTo(0, 0);
  });
  dialog.addEventListener("close", () => {
    if (preview !== current) {
      showPanel(preview, false, true);
      panels[preview].querySelector(".zoom").focus({preventScroll: true});
    }
    view.replaceChildren();
  });
}
