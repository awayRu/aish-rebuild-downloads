(() => {
  "use strict";
  const qr = document.getElementById("send-to-phone");
  const show = document.getElementById("show-qr");
  if (typeof qr?.showModal === "function") {
    show.hidden = false;
    show.addEventListener("click", () => qr.showModal());
    document.getElementById("dismiss-qr").addEventListener("click", () => qr.close());
    qr.addEventListener("click", event => {
      if (event.target !== qr) return;
      const rect = qr.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) qr.close();
    });
    qr.querySelector("a").addEventListener("click", () => qr.close());
  }

  const check = document.getElementById("check");
  const choose = document.getElementById("choose-installer");
  const input = document.getElementById("installer");
  const status = document.getElementById("file-result");
  const actions = document.getElementById("file-next");
  const latest = document.getElementById("version-link");
  const trouble = document.getElementById("trouble-link");
  const mirror = document.getElementById("mirror-link");
  const sizeText = value => new Intl.NumberFormat("ru-RU").format(value);
  let active;
  function report(state, text) {
    check.dataset.state = state;
    check.setAttribute("aria-busy", String(state === "pending"));
    actions.hidden = true;
    status.textContent = text;
  }
  if (!globalThis.crypto?.subtle || !globalThis.Worker || !globalThis.File?.prototype.arrayBuffer) {
    report("notice","Проверка недоступна в этом браузере. Попробуйте открыть страницу в свежей версии браузера по HTTPS.");
    return;
  }
  function finish(state = "", text = "") {
    if (active) {
      clearTimeout(active.deadline);
      active.controller.abort();
      active.worker?.terminate();
      active = null;
    }
    input.value = "";
    choose.textContent = "Выбрать файл";
    report(state,text);
  }
  async function verify(file) {
    if (!file || active) return;
    const name = file.name.toLowerCase();
    const platform = name.endsWith(".apk") ? "android" : name.endsWith(".exe") ? "windows" : "";
    if (!platform) return finish("notice","Для проверки выберите установщик Aish с расширением APK или EXE.");
    const link = document.querySelector("#download-" + platform + " a[download]");
    const expectedUrl = new URL(link.getAttribute("href"), "https://aishr.cc/").href;
    const job = { controller: new AbortController() };
    active = job;
    choose.textContent = "Отменить";
    report("pending","Проверяю сведения о выпуске…");
    job.deadline = setTimeout(() => {
      if (active === job) finish("notice","Время проверки истекло. Проверьте подключение и повторите попытку.");
    }, 35000);
    try {
      // Only a fixed, public URL is fetched. No file name, size or content is sent.
      const options = {credentials:"omit", cache:"no-store", redirect:"error", signal:job.controller.signal};
      // Always ask for the same two public records, independent of file contents.
      const prior = fetch("./previous-release.json", options)
        .then(r => r.ok ? r.json() : null).catch(() => null);
      const response = await fetch("./release.json", options);
      if (!response.ok) throw new Error();
      const manifest = await response.json();
      const previous = await Promise.race([prior, new Promise(resolve => setTimeout(resolve, 1500, null))]);
      if (active !== job) return;
      const record = manifest[platform];
      if (manifest.schema !== 1 || !record?.artifact) throw new Error();
      const system = platform === "android" ? "Android" : "Windows";
      report("pending","Сравниваю файл с выпуском для " + system + "…");
      job.worker = new Worker("./verify.worker.js?v=36.2");
      job.worker.onerror = () => {
        if (active === job) finish("notice","Не удалось запустить проверку. Обновите страницу и попробуйте ещё раз.");
      };
      job.worker.onmessage = ({ data }) => {
        if (active !== job) return;
        const feedback = {
          "different-size":"Размер отличается от текущего выпуска. Размер в байтах — " + sizeText(file.size) +
             ", ожидается " + sizeText(record.artifact.size) + ". " + (file.size < record.artifact.size
                 ? "До размера выпуска не хватает " + sizeText(record.artifact.size - file.size) +
                   " байт. Если загрузка прервалась, нажмите «Продолжить» в списке загрузок браузера."
                 : "Проверьте версию установщика."),
          "different":"Размер совпал, но содержимое отличается. Не запускайте файл. Скачайте установщик заново с основного или запасного сервера.",
          "outdated":"На сайте сменился выпуск. Обновите страницу и повторите проверку.",
          "oversize":"Файл слишком большой для проверки в браузере.",
          "unreadable":"Браузер не смог прочитать файл. Выберите его заново."
        };
        if (data === "match") return finish("ok","Файл совпадает с опубликованной сборкой Aish " + record.version + " для " + system + ".");
        if (data === "previous") finish("previous","Это предыдущий выпуск Aish " + previous[platform].version +
          " для " + system + ". Файл целый. Чтобы обновиться, установите новую версию поверх текущей.");
        else finish("notice", feedback[data] || "Подпись сведений о выпуске не подтверждена. Проверка остановлена.");
        if (["previous", "different-size", "different"].includes(data)) {
          latest.href = "#download-" + platform;
          latest.textContent = "К версии " + record.version + " для " + system;
          trouble.href = "./help.html#" + platform;
          if (mirror) {
            mirror.href = "https://app.aishr.cc/download.html#download-" + platform;
            mirror.textContent = "Запасной сервер для " + system;
            mirror.hidden = data === "previous";
          }
          actions.hidden = false;
        }
      };
      job.worker.postMessage({ file, record, previous, platform, expectedUrl });
    } catch {
      if (active === job) finish("notice","Не удалось получить сведения о выпуске. Проверьте сеть и повторите попытку.");
    }
  }
  choose.hidden = false;
  choose.addEventListener("click", () => active ? finish("","Проверка отменена.") : input.click());
  input.addEventListener("change", () => verify(input.files[0]));
  let depth = 0;
  const hasFiles = e => Array.from(e.dataTransfer?.types || []).includes("Files");
  check.addEventListener("dragenter", e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (++depth === 1 && !active) check.classList.add("dragging");
  });
  check.addEventListener("dragover", e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = active ? "none" : "copy";
  });
  check.addEventListener("dragleave", () => {
    depth = Math.max(0, depth - 1);
    if (!depth) check.classList.remove("dragging");
  });
  check.addEventListener("drop", e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    check.classList.remove("dragging");
    if (active) return;
    const files = e.dataTransfer.files;
    if (files.length === 1) verify(files[0]);
    else finish("notice","Проверяйте по одному файлу за раз.");
  });
  window.addEventListener("pagehide", () => finish());
})();
