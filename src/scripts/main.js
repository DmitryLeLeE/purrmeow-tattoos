/* ==========================================================================
   purrmeow tattoos — поведение страницы.
   Лайтбокс, живая этикетка кадра в корешке, полоса прокрутки и одна пасхалка.
   Без библиотек.
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- тост ---------- */
  var toastEl = document.getElementById("toast");
  var toastTimer = null;

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2600);
  }

  /* ---------- живая этикетка: какой кадр сейчас на экране ---------- */
  var shots = Array.prototype.slice.call(document.querySelectorAll(".shot"));
  var metkaPost = document.getElementById("metka-post");
  var metkaDate = document.getElementById("metka-date");
  var metkaState = document.getElementById("metka-state");
  var bar = document.getElementById("bar");
  var barWrap = document.getElementById("bar-wrap");
  var shown = null;

  function setMetka(shot) {
    if (!shot || shot === shown) return;
    shown = shot;
    if (metkaPost) metkaPost.textContent = "пост " + shot.getAttribute("data-post");
    if (metkaDate) metkaDate.textContent = shot.getAttribute("data-date") || "";
    if (metkaState) metkaState.textContent = shot.getAttribute("data-state") || "";
  }

  /* строка внизу выезжает, когда начинаются кадры: на первом экране она
     закрывала бы текст и фотографию */
  function showBar() {
    if (!barWrap) return;
    var visible = window.scrollY > window.innerHeight * 0.55;
    barWrap.classList.toggle("is-shown", visible);
  }

  function tick() {
    var mid = window.innerHeight * 0.42;
    var best = null;
    var bestDist = Infinity;
    for (var i = 0; i < shots.length; i++) {
      var r = shots[i].getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) continue;
      var d = Math.abs((r.top + r.bottom) / 2 - mid);
      if (d < bestDist) { bestDist = d; best = shots[i]; }
    }
    /* этикетка не дёргается между соседями: пока прежний кадр на экране и новый
       ближе к середине меньше чем на 40 px, оставляем прежний */
    if (shown && best && best !== shown) {
      var rs = shown.getBoundingClientRect();
      if (rs.bottom > 0 && rs.top < window.innerHeight) {
        var current = Math.abs((rs.top + rs.bottom) / 2 - mid);
        if (bestDist + 40 > current) best = shown;
      }
    }
    setMetka(best);
    showBar();

    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var value = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      bar.style.transform = "scaleX(" + value.toFixed(4) + ")";
    }
  }

  if (shots.length) {
    var pending = false;
    var onScroll = function () {
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(function () { pending = false; tick(); });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    tick();
  }

  /* ---------- лайтбокс ---------- */
  var figures = Array.prototype.slice.call(document.querySelectorAll(".shot[data-caption]"));
  var dialog = document.getElementById("lightbox");
  var lbImg = document.getElementById("lightbox-img");
  var lbCaption = document.getElementById("lightbox-caption");
  var lbMeta = document.getElementById("lightbox-meta");
  var lbCount = document.getElementById("lightbox-count");
  var lbLink = document.getElementById("lightbox-link");
  var btnClose = document.getElementById("lightbox-close");
  var btnPrev = document.getElementById("lightbox-prev");
  var btnNext = document.getElementById("lightbox-next");
  var current = 0;
  var lastFocused = null;

  function figureData(index) {
    var fig = figures[index];
    var img = fig.querySelector("img");
    return {
      src: img.getAttribute("src"),
      alt: img.getAttribute("alt") || "",
      w: Number(img.getAttribute("width")) || 0,
      h: Number(img.getAttribute("height")) || 0,
      caption: fig.getAttribute("data-caption") || "",
      link: fig.getAttribute("data-link") || "https://t.me/purrpurrmew",
      post: fig.getAttribute("data-post") || "",
      date: fig.getAttribute("data-date") || "",
      state: fig.getAttribute("data-state") || ""
    };
  }

  function show(index) {
    if (!dialog || !figures.length) return;
    current = (index + figures.length) % figures.length;
    var data = figureData(current);
    lbImg.src = data.src;
    lbImg.alt = data.alt;
    /* размеры кадра задают пропорции до загрузки — окно не прыгает при смене
       вертикального снимка на горизонтальный */
    if (data.w && data.h) { lbImg.width = data.w; lbImg.height = data.h; }
    lbCaption.textContent = data.caption;
    lbCount.textContent = (current + 1) + " / " + figures.length;
    lbLink.href = data.link;
    if (lbMeta) {
      lbMeta.textContent = [data.state, data.date, "пост " + data.post].filter(Boolean).join(" · ");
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
        toast(reduceMotion ? "мяу" : "мяу. вы нашли секрет");
      }
    }
  });
})();
