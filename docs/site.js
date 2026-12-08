const gallery = document.querySelector(".gallery");
const picker = gallery.querySelector(".gallery-picker");
const tabs = Array.from(picker.querySelectorAll("button"));
const panels = tabs.map((tab) => document.getElementById(tab.dataset.panel));
const isAndroid = /android/i.test(navigator.userAgentData?.platform || navigator.userAgent);
const desktopLayout = window.matchMedia("(min-width: 900px)");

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

function syncTabOrientation() {
  picker.setAttribute("aria-orientation", desktopLayout.matches ? "vertical" : "horizontal");
}

syncTabOrientation();
desktopLayout.addEventListener("change", syncTabOrientation);

tabs.forEach((tab, index) => {
  const panel = panels[index];
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", panel.id);
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  panel.tabIndex = 0;

  tab.addEventListener("click", () => selectTab(index));
  tab.addEventListener("keydown", (event) => {
    const previousKey = desktopLayout.matches ? "ArrowUp" : "ArrowLeft";
    const nextKey = desktopLayout.matches ? "ArrowDown" : "ArrowRight";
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

if (isAndroid) {
  document.documentElement.dataset.device = "android";
  const actions = document.querySelector(".hero-actions");
  const windowsButton = actions.querySelector(".hero-windows");
  const androidButton = actions.querySelector(".hero-android");
  actions.prepend(androidButton);
  windowsButton.classList.replace("button-primary", "button-outline");
  androidButton.classList.replace("button-outline", "button-primary");
}

window.addEventListener("load", () => {
  const platform = window.location.hash;
  if (platform === "#download-android" || platform === "#download-windows") {
    document.getElementById(platform.slice(1)).scrollIntoView({ block: "start", behavior: "instant" });
  }
}, { once: true });
