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

  function writing(form, out) {
    const field = form.elements.article;
    const value = field.value;
    const words = (value.match(/[\p{Letter}\p{Number}]+(?:[-’'][\p{Letter}\p{Number}]+)*/gu) || []).length;
    const chars = Array.from(value).length;
    out.textContent = "Слов " + words + "   ·   Знаков " + chars + "   ·   Чтение " + Math.ceil(words/200) + " мин";
    for (const btn of form.querySelectorAll("[data-edit]:not([data-edit=undo])")) btn.disabled = !value;
  }
  function editor(form, render) {
    const field = form.elements.article;
    const undo = form.querySelector("[data-edit=undo]");
    const status = form.querySelector("[role=status]");
    const history = [];
    const replace = next => {
      if (field.value === next) return false;
      history.push(field.value);
      if (history.length > 10) history.shift();
      undo.disabled = false;
      field.value = next;
      render();
      return true;
    };
    field.addEventListener("input", () => {
      // Preserve the browser's own undo stack for manual edits.
      history.length = 0;
      undo.disabled = true;
      status.textContent = "";
    });
    form.addEventListener("click", async event => {
      const button = event.target.closest("[data-edit]");
      if (!button || button.disabled) return;
      const text = field.value;
      switch (button.dataset.edit) {
        case "copy":
          try {
            await navigator.clipboard.writeText(text);
            status.textContent = "Текст скопирован.";
          } catch {
            field.focus();
            field.select();
            status.textContent = "Текст выделен. Выберите «Копировать» в меню устройства.";
          }
          break;
        case "tidy": {
          const cleaned = text.replace(/[ \t]+/g," ").replace(/ *\n */g,"\n").replace(/\n{3,}/g,"\n\n").trim();
          status.textContent = replace(cleaned) ? "Лишние пробелы убраны." : "Лишних пробелов нет.";
          break;
        }
        case "undo":
          if (history.length) {
            field.value = history.pop();
            undo.disabled = !history.length;
            status.textContent = "Изменение отменено.";
            render();
          }
          break;
        case "clear":
          replace("");
          field.focus();
          status.textContent = "Поле очищено. Последнее действие можно отменить.";
          break;
        case "save": {
          const link = document.createElement("a");
          link.href = URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));
          link.download = "Aish.txt";
          document.body.append(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(link.href), 5000);
          status.textContent = "Файл Aish.txt подготовлен.";
          break;
        }
      }
    });
  }

  const choices = [...section.querySelectorAll("[aria-controls]")];
  for (const choice of choices) {
    const form = document.getElementById(choice.getAttribute("aria-controls"));
    const update = {"sales-demo": profit, "compare-demo": compare, "writing-demo": writing}[form.id];
    const render = () => update(form, form.querySelector("output"));
    if (form.id === "writing-demo") editor(form, render);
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
  function followLink() {
    const target = choices.find(btn => "#"+btn.getAttribute("aria-controls") === location.hash);
    if (!target) return;
    target.click();
    requestAnimationFrame(() => section.scrollIntoView({block:"start"}));
  }
  window.addEventListener("hashchange", followLink);
  followLink();
})();
