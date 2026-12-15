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

  // Match whole words and numeric amounts. Keep emoji sequences and whitespace intact.
  function tokens(text) {
    return text.match(/[\p{Letter}\p{Mark}]+(?:[-’'][\p{Letter}\p{Mark}]+)*|\p{Number}+(?:[.,]\p{Number}+)*|\s+|\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*|./gu) || [];
  }

  function compare(form, out) {
    const {old, current, fold} = form.elements;
    const values = [old.value, current.value];
    // Guard before tokenization and before any quadratic allocation. Do not truncate a paste.
    if (values.some(s => s.length > 2400 || Array.from(s).length > 1200)) {
      out.textContent = "Выделите фрагменты до 1 200 знаков. Исходный текст сохранён в полях.";
      return;
    }
    if (values.some(s => !s.trim())) {
      out.textContent = "Заполните обе редакции.";
      return;
    }
    const parts = values.map(tokens);
    const [a,b] = parts.map(items => items.map(word =>
      (fold.checked ? word.toLocaleLowerCase("ru") : word).normalize("NFC")));
    let first = 0, m = a.length, n = b.length;
    while (first < m && a[first] === b[first]) first++;
    if (first === m && first === n) {
      out.textContent = fold.checked ? "Тексты совпадают без учёта регистра." : "Тексты совпадают.";
      return;
    }
    while (m > first && n > first && a[m-1] === b[n-1]) { m--; n--; }
    // Longest common subsequence of the changed middle only, capped at 2.8 MiB.
    const cols = n - first + 1;
    const table = new Uint16Array((m-first+1) * cols);
    const pos = (i,j) => (i-first) * cols + j-first;
    for (let i=m-1; i>=first; i--) {
      for (let j=n-1; j>=first; j--) {
        const cell = pos(i,j);
        table[cell] = a[i] === b[j] ? 1 + table[cell+cols+1] :
          Math.max(table[cell+cols],table[cell+1]);
      }
    }
    const masks = [new Uint8Array(a.length), new Uint8Array(b.length)];
    let i=first, j=first;
    while (i<m || j<n) {
      if (i<m && j<n && a[i]===b[j]) {i++; j++;}
      else if (j>=n || (i<m && table[pos(i+1,j)] >= table[pos(i,j+1)])) masks[0][i++]=1;
      else masks[1][j++]=1;
    }
    const rows = parts.map((words, k) => {
      const row = document.createElement("span");
      const heading = document.createElement("strong");
      heading.className = "change-title";
      heading.textContent = k ? "Стало" : "Было";
      row.append(heading);
      for (let start=0,end; start<words.length; start=end) {
        end=start+1;
        while (end<words.length && masks[k][end]===masks[k][start]) end++;
        const value = words.slice(start,end).join("");
        if (masks[k][start]) {
          const mark = document.createElement(k ? "ins" : "del");
          mark.textContent = value;
          row.append(mark);
        } else row.append(value);
      }
      return row;
    });
    out.replaceChildren(...rows);
    out.scrollTop=0;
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
    if (form.id === "compare-demo") {
      form.querySelector("[data-swap]").addEventListener("click", () => {
        const {old, current} = form.elements;
        [old.value, current.value] = [current.value, old.value];
        render();
      });
    }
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
