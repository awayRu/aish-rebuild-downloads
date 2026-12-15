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
  let active;
  function report(state, text) {
    check.dataset.state = state;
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
      const response = await fetch("./release.json", {
        credentials:"omit", cache:"no-store", redirect:"error", signal:job.controller.signal
      });
      if (!response.ok) throw new Error();
      const manifest = await response.json();
      if (active !== job) return;
      const record = manifest[platform];
      if (manifest.schema !== 1 || !record?.artifact) throw new Error();
      const system = platform === "android" ? "Android" : "Windows";
      report("pending","Сравниваю файл с выпуском для " + system + "…");
      job.worker = new Worker("./verify.worker.js?v=1");
      job.worker.onerror = () => {
        if (active === job) finish("notice","Не удалось запустить проверку. Обновите страницу и попробуйте ещё раз.");
      };
      job.worker.onmessage = ({ data }) => {
        if (active !== job) return;
        const feedback = {
          "different-size":"Размер отличается от текущего выпуска. Проверьте, завершилась ли загрузка. Возможно, у вас другая версия.",
          "different":"Размер совпал, но содержимое отличается. Скачайте актуальный файл заново с этой страницы.",
          "outdated":"На сайте сменился выпуск. Обновите страницу и повторите проверку.",
          "oversize":"Файл слишком большой для проверки в браузере.",
          "unreadable":"Браузер не смог прочитать файл. Выберите его заново."
        };
        if (data === "match") finish("ok","Файл совпадает с опубликованной сборкой Aish " + record.version + " для " + system + ".");
        else finish("notice", feedback[data] || "Подпись сведений о выпуске не подтверждена. Проверка остановлена.");
      };
      job.worker.postMessage({ file, record, platform, expectedUrl });
    } catch {
      if (active === job) finish("notice","Не удалось получить сведения о выпуске. Проверьте сеть и повторите попытку.");
    }
  }
  choose.hidden = false;
  choose.addEventListener("click", () => active ? finish("","Проверка отменена.") : input.click());
  input.addEventListener("change", () => verify(input.files[0]));
  window.addEventListener("pagehide", () => finish());
})();
