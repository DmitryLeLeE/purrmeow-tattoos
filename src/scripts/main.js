/* ==========================================================================
   purrmeow tattoos — галерея с лайтбоксом и одна маленькая пасхалка.
   Без библиотек: всё работает локально в браузере.
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- тост ---------- */
  var toastEl = document.getElementById("toast");
  var toastTimer = null;

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("is-on");
    }, 2600);
  }

  /* ---------- лайтбокс ---------- */
  var figures = Array.prototype.slice.call(document.querySelectorAll(".shot[data-caption]"));
  var dialog = document.getElementById("lightbox");
  var lbImg = document.getElementById("lightbox-img");
  var lbCaption = document.getElementById("lightbox-caption");
  var lbCount = document.getElementById("lightbox-count");
  var lbLink = document.getElementById("lightbox-link");
  var lbMeta = document.getElementById("lightbox-meta");
  var btnClose = document.getElementById("lightbox-close");
  var btnPrev = document.getElementById("lightbox-prev");
  var btnNext = document.getElementById("lightbox-next");
  var current = 0;
  var lastFocused = null;

  var KIND_LABEL = {
    work: "работа",
    sketch: "эскиз",
    mockup: "примерка",
    process: "процесс"
  };

  function figureData(index) {
    var fig = figures[index];
    var img = fig.querySelector("img");
    return {
      src: img.getAttribute("src"),
      alt: img.getAttribute("alt") || "",
      caption: fig.getAttribute("data-caption") || "",
      link: fig.getAttribute("data-link") || "https://t.me/purrpurrmew",
      post: fig.getAttribute("data-post") || "",
      date: fig.getAttribute("data-date") || "",
      kind: fig.getAttribute("data-kind") || ""
    };
  }

  function show(index) {
    if (!dialog || !figures.length) return;
    current = (index + figures.length) % figures.length;
    var data = figureData(current);
    lbImg.src = data.src;
    lbImg.alt = data.alt;
    lbCaption.textContent = data.caption;
    lbCount.textContent = (current + 1) + " / " + figures.length;
    lbLink.href = data.link;
    if (lbMeta) {
      var bits = [];
      if (KIND_LABEL[data.kind]) bits.push(KIND_LABEL[data.kind]);
      if (data.date) bits.push(data.date);
      if (data.post) bits.push("пост " + data.post);
      lbMeta.textContent = bits.join(" · ");
    }
  }

  function openLightbox(index) {
    if (!dialog || typeof dialog.showModal !== "function") {
      window.open(figureData(index).link, "_blank", "noopener");
      return;
    }
    lastFocused = document.activeElement;
    show(index);
    dialog.showModal();
    document.body.classList.add("no-scroll");
    if (btnClose) btnClose.focus();
  }

  function closeLightbox() {
    if (!dialog || !dialog.open) return;
    dialog.close();
  }

  if (dialog) {
    dialog.addEventListener("close", function () {
      document.body.classList.remove("no-scroll");
      if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
      lastFocused = null;
    });
    if (btnClose) btnClose.addEventListener("click", closeLightbox);
    if (btnPrev) btnPrev.addEventListener("click", function () { show(current - 1); });
    if (btnNext) btnNext.addEventListener("click", function () { show(current + 1); });

    document.addEventListener("keydown", function (event) {
      if (!dialog.open) return;
      if (event.key === "ArrowLeft") { event.preventDefault(); show(current - 1); }
      if (event.key === "ArrowRight") { event.preventDefault(); show(current + 1); }
    });

    var touchStartX = 0;
    var stage = dialog.querySelector(".lightbox__stage");
    if (stage) {
      stage.addEventListener("touchstart", function (event) {
        touchStartX = event.changedTouches[0].clientX;
      }, { passive: true });
      stage.addEventListener("touchend", function (event) {
        var dx = event.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 45) show(current + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }
  }

  figures.forEach(function (fig, index) {
    var btn = fig.querySelector(".shot__btn");
    if (!btn) return;
    btn.addEventListener("click", function () { openLightbox(index); });
  });

  /* ---------- пасхалка: наберите purr ---------- */
  var typed = "";
  document.addEventListener("keydown", function (event) {
    if (dialog && dialog.open) return;
    if (event.key && event.key.length === 1) {
      typed = (typed + event.key.toLowerCase()).slice(-8);
      if (typed.indexOf("purr") !== -1) {
        typed = "";
        toast("мяу. вы нашли секрет");
      }
    }
  });
})();
