(() => {
  "use strict";
  const section = document.querySelector("#examples");
  if (!section) return;
  const formatter = new Intl.NumberFormat("ru-RU", {maximumFractionDigits: 2});
  const amount = cents => formatter.format(cents / 100) + " ₽";

  function profit(form, out) {
    const [units, price, cost] = [...form.querySelectorAll("input")].map(input => input.value.trim().replace(",", "."));
    if (!/^[1-9]\d{0,5}$/.test(units) || ![price, cost].every(n => /^\d{1,7}(?:\.\d{1,2})?$/.test(n))) {
      out.textContent = "Введите целое количество больше нуля. Для цены и себестоимости укажите рубли и до двух знаков после запятой.";
      return;
    }
    const income = Number(units) * Math.round(Number(price) * 100);
    const total = income - Number(units) * Math.round(Number(cost) * 100);
    const margin = income ? formatter.format(100 * total / income) + " %" : "нет выручки";
    out.textContent = "Прибыль " + amount(total) + "  ·  Маржа " + margin + "  ·  Выручка " + amount(income);
  }

  function compare(form, out) {
    const [a, b] = [...form.querySelectorAll("textarea")].map(field => [...field.value]);
    if (!a.join("").trim() || !b.join("").trim()) {
      out.textContent = "Заполните обе редакции.";
      return;
    }
    let from = 0, end = 0;
    while (from < a.length && a[from] === b[from]) from++;
    if (from === a.length && from === b.length) {
      out.textContent = "Тексты совпадают.";
      return;
    }
    while (end < Math.min(a.length, b.length) - from && a[a.length - end - 1] === b[b.length - end - 1]) end++;
    // Keep an edited amount or a date component readable as a whole.
    const digit = c => c != null && /^\d$/u.test(c);
    while (from && digit(a[from-1]) && (digit(a[from]) || digit(b[from]))) from--;
    while (end && digit(a[a.length-end]) && (digit(a[a.length-end-1]) || digit(b[b.length-end-1]))) end--;
    out.replaceChildren();
    for (const [parts, tag] of [[a, "del"], [b, "ins"]]) {
      const row = document.createElement("span");
      const segment = document.createElement(tag);
      segment.textContent = parts.slice(from, parts.length - end).join("") || "∅";
      row.append(parts.slice(0, from).join(""), segment, parts.slice(parts.length - end).join(""));
      out.append(row);
    }
  }

  const choices = [...section.querySelectorAll("[aria-controls]")];
  for (const choice of choices) {
    const form = document.getElementById(choice.getAttribute("aria-controls"));
    const render = () => (form.id === "sales-demo" ? profit : compare)(form, form.querySelector("output"));
    form.addEventListener("input", render);
    form.addEventListener("reset", () => requestAnimationFrame(render));
    form.addEventListener("submit", event => event.preventDefault());
    choice.addEventListener("click", () => {
      for (const button of choices) {
        button.setAttribute("aria-pressed", String(button === choice));
        document.getElementById(button.getAttribute("aria-controls")).hidden = button !== choice;
      }
    });
    render();
  }
  section.hidden = false;
})();
