/* Search is deliberately local: neither page content nor search terms leave this document. */
(() => {
  "use strict";
  const normalize = s => s.toLocaleLowerCase("ru").replace(/ё/g,"е").replace(/\s+/g," ").trim();
  const matches = (label, query) => {
    const index = normalize(label);
    return normalize(query).split(" ").every(part => index.includes(part));
  };
  const links = [
    ["Открыть чат","https://app.aishr.cc/account/workspace","Браузер","веб диалог ии нейросеть"],
    ["Скачать для Windows","./download.html#download-windows","Приложения","exe установить виндовс пк компьютер"],
    ["Скачать для Android","./download.html#download-android","Приложения","apk установить андроид смартфон телефон планшет"],
    ["Модели и лимиты","./models.html","Возможности","чат изображения тариф free генерация"],
    ["Планировщик в приложении","./help.html#checklist","Поддержка","задачи вставка перенос импорт из списка заметка"],
    ["Войти на другом устройстве","./help.html#device","Поддержка","новый телефон переезд перенос пароль аккаунт"],
    ["Чек-лист из текста","./#checklist-demo","Инструменты","чеклист список дел сделать задачи план Markdown сохранить md"],
    ["Статистика текста","./#writing-demo","Инструменты","слова знаки время чтения пробелы длина txt"],
    ["Сравнить два текста","./#compare-demo","Инструменты","разница сравнение редакций правки найти отличия"],
    ["Прибыль и маржа","./#sales-demo","Инструменты","доход расходы посчитать калькулятор выручка"],
    ["Где мои чаты?","./help.html#history","Поддержка","история старые переписка архив пропали сохранить"],
    ["Проверить скачанный файл","./download.html#check","Приложения","сравнить загрузку установщик целостность проверка apk exe файл"],
    ["Не скачивается Aish","./help.html#transfer","Поддержка","запасной сервер зеркало загрузка обрыв сети скачать докачка APK EXE"],
    ["Проблема с установкой APK","./help.html#android","Поддержка","пакет поврежден android телефон"],
    ["Установка на Windows","./help.html#windows","Поддержка","exe ошибка обновить файл занят"],
    ["Забыли пароль?","./help.html#password","Поддержка","восстановить вход логин"],
    ["Не приходит код подтверждения","./help.html#mail","Поддержка","письмо email почта регистрация"],
    ["Сочетания клавиш","./help.html#keyboard","Поддержка","горячие кнопки enter ctrl"],
    ["Обратиться в поддержку","./help.html#contact","Поддержка","ошибка вопрос ответ связаться помощь"],
    ["Профиль и вход","https://app.aishr.cc/account","Кабинет","регистрация аккаунт войти"],
    ["Aish Premium","./premium.html","Тарифы","премиум подписка цена стоимость покупки"],
    ["Подобрать тариф","./premium.html#estimate","Тарифы","калькулятор расхода рассчитать дневной лимит токены токенов картинок изображений стоимость free premium бесплатно"],
    ["Мои устройства","https://app.aishr.cc/account/devices","Кабинет","выход завершить сеанс устройство телефон"],
    ["Мои обращения","https://app.aishr.cc/account/support","Кабинет","поддержка ответы статус тикет переписка письма"],
    ["Управление подпиской","https://app.aishr.cc/account/billing","Кабинет","премиум оплата статус заказа продление"],
    ["Что нового","./changes.html","Приложения","обновления версия"],
    ["Конфиденциальность","./privacy.html","Документы","данные история"],
    ["Условия использования","./terms.html","Документы","правила"],
    ["Экраны приложения","./#screens","Возможности","галерея фото интерфейс демонстрация скриншоты"],
    ["Редактор Python","./#screen-python","Экраны","python код запуск консоль программа кнопка f5 питон"],
    ["Документы и PDF","./#screen-pdf","Экраны","слова документ pdf текст файл txt docx чтение извлечение таблица"],
    ["Генерация изображений","./#screen-images","Экраны","создать картинку фото графика генератор иллюстрация"],
    ["Поиск по переписке","./#screen-history","Экраны","история найти в чатах ответ диалог сообщения фраза"],
    ["Работа с проектами","./#screen-projects","Экраны","чаты проект инструкции задачи"],
    ["Aish на планшете","./#screen-tablet","Экраны","приложение режим экран планшета"],
    ["Инструменты Android","./#screen-android","Экраны","телефон мобильный приложение"],
    ["Рабочее окно Windows","./#screen-windows","Экраны","на пк компьютер приложение"],
    ["Главная","./","Aish","домой начало"]
  ];

  const trigger = document.querySelector(".find-open");
  if (trigger && typeof HTMLDialogElement !== "undefined") {
    const overlay = document.createElement("dialog");
    overlay.className = "finder";
    overlay.setAttribute("aria-label", "Перейти к разделу");
    overlay.innerHTML = '<div class="finder-head"><input type="search" autocomplete="off" maxlength="160" placeholder="Поиск по сайту" aria-label="Поиск по сайту" autofocus><button type="button" aria-label="Закрыть поиск">Esc</button></div><p class="finder-count" role="status"></p><nav aria-label="Найденные разделы" class="finder-list"></nav>';
    document.body.append(overlay);
    const input = overlay.querySelector("input");
    const list = overlay.querySelector("nav");
    const count = overlay.querySelector("p");
    const close = () => overlay.close();
    const update = () => {
      const phrase = input.value;
      const result = links.filter(item => matches([item[0],item[2],item[3]].join(" "),phrase));
      count.textContent = !result.length ? "Нет совпадений. Попробуйте другое слово." :
        phrase.trim() ? "Найдено разделов — "+result.length : "Быстрые переходы";
      list.replaceChildren(...result.map(([name,href,kind])=>{
        const item = document.createElement("a");
        item.href = href;
        const group = document.createElement("span");
        group.textContent = kind;
        item.append(name,group);
        item.addEventListener("click", event => {
          close();
          if (item.pathname === location.pathname && item.origin === location.origin && item.hash && item.hash === location.hash) {
            event.preventDefault();
            window.dispatchEvent(new Event("hashchange"));
          }
        });
        return item;
      }));
      list.scrollTop = 0;
    };
    const open = () => {
      if (document.querySelector("dialog[open]")) return;
      input.value = "";
      update();
      overlay.showModal();
      input.focus();
    };
    trigger.hidden = false;
    trigger.addEventListener("click", open);
    overlay.querySelector("button").addEventListener("click", close);
    overlay.addEventListener("click", e => {
      if (e.target !== overlay) return;
      const bounds = overlay.getBoundingClientRect();
      if (e.clientX<bounds.left || e.clientX>bounds.right || e.clientY<bounds.top || e.clientY>bounds.bottom) close();
    });
    input.addEventListener("input", update);
    overlay.addEventListener("keydown", event => {
      if (event.isComposing || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
      const options = [input, ...list.querySelectorAll("a")];
      if (event.key === "Enter" && event.target === input && options[1]) {
        event.preventDefault();
        options[1].click();
      }
      if (!["ArrowDown","ArrowUp"].includes(event.key)) return;
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const current = Math.max(0,options.indexOf(event.target));
      options[(current+direction+options.length) % options.length].focus();
    });
    document.addEventListener("keydown", event => {
      if (event.isComposing || event.repeat || event.altKey || event.shiftKey) return;
      if (event.target.closest('input,textarea,select,[contenteditable=true]')) return;
      if (((event.ctrlKey || event.metaKey) && event.code === "KeyK") ||
          (!event.ctrlKey && !event.metaKey && event.key === "/")) {
        event.preventDefault();
        open();
      }
    });
  }

  const faq = document.querySelector(".support-tools");
  if (faq) {
    const input = faq.querySelector("input");
    const topics = [...faq.querySelectorAll("[data-topic]")];
    const questions = [...document.querySelectorAll("details[data-question]")];
    const summary = document.getElementById("matches");
    const reset = document.querySelector(".reset-faq");
    let topic = "all";
    const filter = () => {
      let total = 0;
      for (const button of topics) button.setAttribute("aria-pressed", String(button.dataset.topic === topic));
      for (const row of questions) {
        row.hidden = !(topic === "all" || row.dataset.question === topic) ||
          !matches(row.textContent+" "+row.dataset.keys, input.value);
        if (!row.hidden) total++;
      }
      summary.textContent = total === 0 ? "Совпадений нет. Измените запрос или напишите в поддержку." :
        input.value.trim() ? "Найдено ответов — "+total : "";
      reset.hidden = total>0;
    };
    const clear = () => {
      topic = "all";
      input.value = "";
      filter();
    };
    const reveal = () => {
      const target = questions.find(item => "#"+item.id === location.hash);
      if (!target) return;
      clear();
      target.open = true;
      requestAnimationFrame(() => target.scrollIntoView({block:"center"}));
    };
    reset.addEventListener("click", () => {clear(); input.focus()});
    input.addEventListener("input",filter);
    input.addEventListener("keydown", e => {
      if (e.key==="Enter" && !e.isComposing) {
        e.preventDefault();
        const first = questions.find(item => !item.hidden);
        if (first) {first.open=true; first.querySelector("summary").focus()}
      }
    });
    for (const button of topics) button.addEventListener("click",()=>{
      topic=button.dataset.topic;
      filter();
    });
    faq.hidden=false;
    window.addEventListener("hashchange", reveal);
    window.addEventListener("pageshow",filter);
    reveal();
  }

  for (const button of document.querySelectorAll(".copy-link")) {
    const anchor = button.closest(".platform").querySelector("a[download]");
    const status = document.querySelector(".copy-status");
    if (!anchor || !status || !navigator.clipboard?.writeText) continue;
    button.hidden = false;
    button.addEventListener("click",async()=>{
      try {
        await navigator.clipboard.writeText(anchor.href);
        status.textContent = "Ссылка на "+(anchor.pathname.endsWith(".apk") ? "APK" : "EXE")+" скопирована";
      } catch {
        status.textContent = "Скопируйте ссылку через меню кнопки скачивания.";
      }
    });
  }
})();
