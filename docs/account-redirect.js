"use strict";

(() => {
  const link = document.getElementById("portal-link");
  const target = new URL(link.href);
  const query = new URLSearchParams(location.search);
  // Forward only known, non-secret navigation values to the fixed portal origin.
  if (target.origin !== "https://app.aishr.cc") return;
  const allowed = {
    appearance: ["modern", "classic"],
    mode: ["login", "register"],
  };
  const id = /^[a-f0-9]{32}$/;
  const job = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
  const categories = ["billing", "account", "install", "other"];
  if (target.pathname === "/account") {
    allowed.next = ["account", "chat", "new-chat", "images", "billing", "support", "devices", "models"];
    const next = query.get("next") || "";
    if (/^(?:thread|support)-[0-9a-f]{32}$/.test(next) ||
        (next.startsWith("job-") && job.test(next.slice(4))) ||
        (next.startsWith("help-") && categories.includes(next.slice(5)))) allowed.next.push(next);
  } else if (target.pathname === "/account/workspace") {
    if (id.test(query.get("thread"))) target.searchParams.set("thread", query.get("thread"));
    else allowed.create = ["chat", "image"];
  } else if (target.pathname === "/account/support") {
    if (id.test(query.get("ticket"))) target.searchParams.set("ticket", query.get("ticket"));
    else {
      allowed.category = categories;
      if (location.hash === "#compose-support") target.hash = "compose-support";
    }
  } else if (target.pathname === "/account/billing") {
    allowed.payment = ["return"];
  } else if (target.pathname === "/account/ai" && job.test(query.get("job"))) {
    target.searchParams.set("job", query.get("job"));
  }
  for (const [name, values] of Object.entries(allowed)) {
    const value = query.get(name);
    if (values.includes(value)) target.searchParams.set(name, value);
  }
  link.href = target.href;
  location.replace(target.href);
})();
