"use strict";

(() => {
  const link = document.getElementById("portal-link");
  const target = new URL(link.href);
  const query = new URLSearchParams(location.search);
  const allowed = {
    appearance: ["modern", "classic"],
    mode: ["login", "register"],
    next: ["account", "chat", "billing", "support"],
  };

  for (const [name, values] of Object.entries(allowed)) {
    const value = query.get(name);
    if (values.includes(value)) target.searchParams.set(name, value);
  }
  location.replace(target.href);
})();
