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

  // A hidden template keeps inactive screenshots out of the initial download.
  function showPanel(index, moveFocus = false) {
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
    tab.addEventListener("click", () => showPanel(index));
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
        showPanel(destinations[event.key], true);
      }
    });
  });
  const start = isAndroid ? (matchMedia("(min-width: 720px)").matches ? "tablet" : "android") : "windows";
  const open = name => showPanel(tabs.findIndex(tab => tab.dataset.panel === "screen-" + name));
  open(start);
  section.classList.add("is-enhanced");
  picker.hidden = false;
  document.querySelectorAll("[data-open]").forEach(item => {
    item.addEventListener("click", () => open(item.dataset.open));
  });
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
      showPanel(preview);
      panels[preview].querySelector(".zoom").focus({preventScroll: true});
    }
    view.replaceChildren();
  });
}