const isAndroid = /android/i.test(navigator.userAgentData?.platform || navigator.userAgent);
const gallery = document.querySelector(".gallery");
if (gallery) {
const picker = gallery.querySelector(".gallery-picker");
const tabs = Array.from(picker.querySelectorAll("button"));
const panels = tabs.map((tab) => document.getElementById(tab.dataset.panel));



function selectTab(selectedIndex, moveFocus = false) {
  tabs.forEach((tab, index) => {
    const isSelected = index === selectedIndex;
    tab.setAttribute("aria-selected", String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
    panels[index].hidden = !isSelected;
  });
  if (moveFocus) {
    tabs[selectedIndex].focus();
  }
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

  tab.addEventListener("click", () => selectTab(index));
  tab.addEventListener("keydown", (event) => {
    const previousKey = "ArrowLeft";
    const nextKey = "ArrowRight";
    const destinations = {
      [previousKey]: (index + tabs.length - 1) % tabs.length,
      [nextKey]: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    if (Object.hasOwn(destinations, event.key)) {
      event.preventDefault();
      selectTab(destinations[event.key], true);
    }
  });
});

const target = isAndroid ? (window.matchMedia("(min-width: 720px)").matches ? "screen-tablet" : "screen-android")
                         : "screen-windows";
selectTab(tabs.findIndex((tab) => tab.dataset.panel === target));
gallery.classList.add("is-enhanced");
picker.hidden = false;


document.querySelectorAll('[data-open]').forEach(item => {
  item.addEventListener('click', () => selectTab(tabs.findIndex(t => t.dataset.panel === 'screen-' + item.dataset.open)));
});
const dialog = gallery.querySelector('dialog');
const view = dialog.querySelector('.view');
const ratio = dialog.querySelector('.ratio');
gallery.querySelectorAll('.zoom').forEach(button => button.addEventListener('click', () => {
  const img = button.querySelector('img').cloneNode();
  img.loading = 'eager';
  view.replaceChildren(img);
  view.classList.remove('actual');
  ratio.setAttribute('aria-pressed','false');
  dialog.showModal();
}));
ratio.addEventListener('click', () => ratio.setAttribute('aria-pressed',String(view.classList.toggle('actual'))));
}
if (isAndroid) {
  const downloads = document.querySelector('.platforms');
  if (downloads) downloads.prepend(document.querySelector('#download-android'));
}
