/* ==========================================================================
   purrmeow tattoos — поведение страницы.
   3 скина (зелёный / ночь / зин), фильтр архива + режим «контакт-лист»,
   лайтбокс с лупой 1:1, живая строка состояния с IE-подсказками, локальный
   счётчик визитов, кликабельная авторская графика и пасхалка «purr».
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
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2800);
  }

  /* ---------- 3 скина страницы (сохраняется в localStorage) ---------- */
  var THEME_COLORS = { green: "#189a18", night: "#0d0d10", zine: "#f1eee5" };
  var SKIN_LABELS = { green: "родной зелёный ★", night: "ночная готика ☾", zine: "ксерокс-зин ✂" };
  var skinBtns = Array.prototype.slice.call(document.querySelectorAll("[data-skin-set]"));
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function applySkin(skin, announce) {
    var clean = (skin === "night" || skin === "zine") ? skin : "green";
    if (clean === "green") document.documentElement.removeAttribute("data-skin");
    else document.documentElement.setAttribute("data-skin", clean);

    if (themeMeta) themeMeta.setAttribute("content", THEME_COLORS[clean]);
    skinBtns.forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-skin-set") === clean);
    });
    try { localStorage.setItem("purrmeow-skin", clean); } catch (e) {}
    if (announce) toast("скин: " + SKIN_LABELS[clean]);
  }

  if (skinBtns.length) {
    var savedSkin = "green";
    try { savedSkin = localStorage.getItem("purrmeow-skin") || "green"; } catch (e) {}
    applySkin(savedSkin, false);
    skinBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applySkin(btn.getAttribute("data-skin-set"), true);
      });
    });
  }

  /* ---------- пауза бегущей строки по клику ---------- */
  var ticker = document.getElementById("ticker");
  if (ticker) {
    ticker.addEventListener("click", function () {
      var paused = ticker.classList.toggle("is-paused");
      toast(paused ? "бегущая строка на паузе" : "бегущая строка снова бежит ★");
    });
  }

  /* ---------- живая строка состояния: активный кадр + IE-подсказки ---------- */
  var shots = Array.prototype.slice.call(document.querySelectorAll(".shot"));
  var metkaLabel = document.getElementById("metka-label");
  var metkaPost = document.getElementById("metka-post");
  var metkaDate = document.getElementById("metka-date");
  var metkaState = document.getElementById("metka-state");
  var bar = document.getElementById("bar");
  var barWrap = document.getElementById("bar-wrap");
  var shown = null;
  var hoverHint = "";

  function renderStatusBar() {
    if (hoverHint) {
      if (metkaLabel) metkaLabel.textContent = "инфо";
      if (metkaPost) metkaPost.textContent = hoverHint;
      if (metkaDate) metkaDate.textContent = "";
      if (metkaState) metkaState.textContent = "★";
      return;
    }
    if (metkaLabel) metkaLabel.textContent = "кадр";
    if (shown) {
      if (metkaPost) metkaPost.textContent = "пост " + shown.getAttribute("data-post");
      if (metkaDate) metkaDate.textContent = shown.getAttribute("data-date") || "";
      if (metkaState) metkaState.textContent = shown.getAttribute("data-state") || "";
    } else {
      if (metkaPost) metkaPost.textContent = "—";
      if (metkaDate) metkaDate.textContent = "—";
      if (metkaState) metkaState.textContent = "—";
    }
  }

  function setMetka(shot) {
    if (!shot || shot === shown) return;
    shown = shot;
    renderStatusBar();
  }

  function showBar() {
    if (!barWrap) return;
    var visible = window.scrollY > window.innerHeight * 0.45 || Boolean(hoverHint);
    barWrap.classList.toggle("is-shown", visible);
  }

  function tick() {
    var mid = window.innerHeight * 0.42;
    var best = null;
    var bestDist = Infinity;
    for (var i = 0; i < shots.length; i++) {
      if (shots[i].classList.contains("is-hidden")) continue;
      var r = shots[i].getBoundingClientRect();
      if (r.height === 0 || r.bottom < 0 || r.top > window.innerHeight) continue;
      var d = Math.abs((r.top + r.bottom) / 2 - mid);
      if (d < bestDist) { bestDist = d; best = shots[i]; }
    }
    if (shown && !shown.classList.contains("is-hidden") && best && best !== shown) {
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

  var hinted = Array.prototype.slice.call(document.querySelectorAll("[data-hint]"));
  hinted.forEach(function (el) {
    el.addEventListener("mouseenter", function () {
      hoverHint = el.getAttribute("data-hint") || "";
      renderStatusBar();
      showBar();
    });
    el.addEventListener("mouseleave", function () {
      hoverHint = "";
      renderStatusBar();
      showBar();
    });
  });

  /* ---------- лайтбокс с лупой 1:1 ---------- */
  var allFigures = Array.prototype.slice.call(document.querySelectorAll(".shot[data-caption]"));
  var dialog = document.getElementById("lightbox");
  var lbImg = document.getElementById("lightbox-img");
  var lbCaption = document.getElementById("lightbox-caption");
  var lbMeta = document.getElementById("lightbox-meta");
  var lbCount = document.getElementById("lightbox-count");
  var lbLink = document.getElementById("lightbox-link");
  var btnClose = document.getElementById("lightbox-close");
  var btnZoom = document.getElementById("lightbox-zoom");
  var btnPrev = document.getElementById("lightbox-prev");
  var btnNext = document.getElementById("lightbox-next");
  var visibleFigures = allFigures.slice();
  var current = 0;
  var lastFocused = null;

  function syncVisibleFigures() {
    var vis = allFigures.filter(function (f) { return !f.classList.contains("is-hidden"); });
    visibleFigures = vis.length ? vis : allFigures.slice();
  }

  function setZoom(on) {
    if (!dialog) return;
    dialog.classList.toggle("is-zoomed", Boolean(on));
    if (btnZoom) {
      btnZoom.setAttribute("aria-pressed", on ? "true" : "false");
      btnZoom.textContent = on ? "уменьшить" : "лупа 1:1";
    }
  }

  function figureData(fig) {
    var img = fig.querySelector("img");
    return {
      src: img.getAttribute("src"),
      alt: img.getAttribute("alt") || "",
      w: Number(img.getAttribute("width")) || 0,
      h: Number(img.getAttribute("height")) || 0,
      caption: fig.getAttribute("data-caption") || "",
      note: fig.getAttribute("data-note") || "",
      link: fig.getAttribute("data-link") || "https://t.me/purrpurrmew",
      post: fig.getAttribute("data-post") || "",
      date: fig.getAttribute("data-date") || "",
      state: fig.getAttribute("data-state") || ""
    };
  }

  function show(index) {
    if (!dialog || !visibleFigures.length) return;
    setZoom(false);
    current = (index + visibleFigures.length) % visibleFigures.length;
    var data = figureData(visibleFigures[current]);
    lbImg.src = data.src;
    lbImg.alt = data.alt;
    if (data.w && data.h) { lbImg.width = data.w; lbImg.height = data.h; }
    lbCaption.textContent = data.note ? (data.caption + " — " + data.note) : data.caption;
    lbCount.textContent = (current + 1) + " / " + visibleFigures.length;
    lbLink.href = data.link;
    if (lbMeta) {
      lbMeta.textContent = [data.state, data.date, "пост #" + data.post].filter(Boolean).join(" · ");
    }
  }

  function openLightbox(fig) {
    syncVisibleFigures();
    var idx = visibleFigures.indexOf(fig);
    if (idx === -1) idx = 0;
    if (!dialog || typeof dialog.showModal !== "function") {
      window.open(figureData(visibleFigures[idx]).link, "_blank", "noopener");
      return;
    }
    lastFocused = document.activeElement;
    show(idx);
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
      setZoom(false);
      document.body.classList.remove("no-scroll");
      if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
      lastFocused = null;
    });
    if (btnClose) btnClose.addEventListener("click", closeLightbox);
    if (btnPrev) btnPrev.addEventListener("click", function () { show(current - 1); });
    if (btnNext) btnNext.addEventListener("click", function () { show(current + 1); });
    if (btnZoom) btnZoom.addEventListener("click", function () {
      setZoom(!dialog.classList.contains("is-zoomed"));
    });
    if (lbImg) lbImg.addEventListener("click", function () {
      setZoom(!dialog.classList.contains("is-zoomed"));
    });

    document.addEventListener("keydown", function (event) {
      if (!dialog.open) return;
      if (event.key === "ArrowLeft") { event.preventDefault(); show(current - 1); }
      else if (event.key === "ArrowRight") { event.preventDefault(); show(current + 1); }
      else if (event.key && event.key.toLowerCase() === "z") {
        event.preventDefault();
        setZoom(!dialog.classList.contains("is-zoomed"));
      }
    });

    var touchStartX = 0;
    var stage = document.getElementById("lightbox-stage");
    if (stage) {
      stage.addEventListener("touchstart", function (event) {
        touchStartX = event.changedTouches[0].clientX;
      }, { passive: true });
      stage.addEventListener("touchend", function (event) {
        if (dialog.classList.contains("is-zoomed")) return;
        var dx = event.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 45) show(current + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }
  }

  allFigures.forEach(function (fig) {
    var btn = fig.querySelector(".shot__btn");
    if (!btn) return;
    btn.addEventListener("click", function () { openLightbox(fig); });
  });

  /* ---------- фильтр архива + переключатель «коллаж / контакт-лист» ---------- */
  var filterBar = document.getElementById("filterbar");
  var shownCountEl = document.getElementById("shown-count");
  var groups = Array.prototype.slice.call(document.querySelectorAll(".g, .one"));

  if (filterBar && shots.length) {
    var filterBtns = Array.prototype.slice.call(filterBar.querySelectorAll("[data-filter]"));
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var mode = btn.getAttribute("data-filter");
        filterBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); });

        var shownCount = 0;
        shots.forEach(function (shot) {
          var isHero = Boolean(shot.closest(".hero"));
          var kind = shot.getAttribute("data-kind") || "";
          var status = shot.getAttribute("data-status") || "";
          var match =
            mode === "all" ||
            (mode === "work" && kind === "work") ||
            (mode === "fresh" && status === "fresh") ||
            (mode === "healed" && status === "healed") ||
            (mode === "other" && (kind === "process" || kind === "mockup"));

          /* главный кадр на первом экране всегда виден */
          shot.classList.toggle("is-hidden", !isHero && !match);
          if (match) shownCount++;
        });

        groups.forEach(function (grp) {
          var hasVisible = grp.querySelector(".shot:not(.is-hidden)") !== null;
          grp.classList.toggle("is-empty", !hasVisible);
        });

        if (shownCountEl) shownCountEl.textContent = shownCount + " / " + shots.length;
        syncVisibleFigures();
        tick();
        toast("архив: " + btn.textContent.trim());
      });
    });
  }

  var viewBtns = Array.prototype.slice.call(document.querySelectorAll("[data-view]"));
  viewBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var view = btn.getAttribute("data-view");
      var isSheet = view === "sheet";
      document.body.classList.toggle("view-sheet", isSheet);
      viewBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
      tick();
      toast(isSheet ? "вид: контакт-лист фотоплёнки" : "вид: авторский коллаж");
    });
  });

  /* ---------- клики по авторской туши и стикерам ---------- */
  var interactiveArt = Array.prototype.slice.call(document.querySelectorAll("[data-msg]"));
  interactiveArt.forEach(function (el) {
    el.addEventListener("click", function () {
      toast(el.getAttribute("data-msg"));
      el.classList.add("is-popped");
      setTimeout(function () { el.classList.remove("is-popped"); }, 140);
    });
  });

  /* ---------- сворачиваемая доска объявлений ---------- */
  var notepadWin = document.getElementById("notepad-win");
  var notepadMin = document.getElementById("notepad-min");
  if (notepadWin && notepadMin) {
    notepadMin.addEventListener("click", function () {
      var collapsed = notepadWin.classList.toggle("is-collapsed");
      notepadMin.textContent = collapsed ? "[развернуть]" : "[свернуть]";
      notepadMin.setAttribute("aria-expanded", collapsed ? "false" : "true");
    });
  }

  /* ---------- интерактивные веб-кнопки 88×31 ---------- */
  var gbadges = Array.prototype.slice.call(document.querySelectorAll("button.gbadge[data-badge]"));
  gbadges.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-badge");
      if (id === "res") {
        toast("ваш экран: " + window.innerWidth + "×" + window.innerHeight + " (на ЭЛТ 1024×768 было бы ещё трушнее)");
      } else if (id === "saratov") {
        toast("Саратов на связи ★ запись через @sappyvamp");
      } else if (id === "nezh") {
        toast("мрачная нежнятина ♡ колючки, звёзды, котики");
      } else if (id === "html") {
        toast("собрано руками на чистом HTML + CSS без конструкторов");
      } else if (id === "vamp") {
        toast("vampiric tattoo club ☾ приходите за зубками");
      }
    });
  });

  /* ---------- честный локальный счётчик визитов в духе нулевых ---------- */
  var visitEl = document.getElementById("visit-num");
  if (visitEl) {
    var count = 1;
    try {
      count = (parseInt(localStorage.getItem("purrmeow-visits") || "0", 10) || 0) + 1;
      localStorage.setItem("purrmeow-visits", String(count));
    } catch (e) {}
    visitEl.textContent = String(count).padStart(4, "0");
  }

  /* ---------- пасхалка: наберите purr (плоские SVG-звёзды, без text-shadow) ---------- */
  function sparkleBurst() {
    if (reduceMotion) return;
    var colors = ["#fff54f", "#ff8fc8", "#ffffff"];
    for (var i = 0; i < 14; i++) {
      var svgNS = "http://www.w3.org/2000/svg";
      var svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 16 16");
      svg.setAttribute("class", "sparkle-burst");
      svg.style.left = (15 + Math.random() * 70) + "vw";
      svg.style.top = (20 + Math.random() * 60) + "vh";
      svg.style.setProperty("--dx", Math.round((Math.random() - 0.5) * 140) + "px");
      svg.style.setProperty("--dy", Math.round(-45 - Math.random() * 95) + "px");

      var path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", "M8 0 L10 6 L16 8 L10 10 L8 16 L6 10 L0 8 L6 6 Z");
      path.setAttribute("fill", colors[i % colors.length]);
      path.setAttribute("stroke", "#000");
      path.setAttribute("stroke-width", "1.4");
      svg.appendChild(path);
      document.body.appendChild(svg);

      (function (node) {
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 950);
      })(svg);
    }
  }

  var typed = "";
  document.addEventListener("keydown", function (event) {
    if (dialog && dialog.open) return;
    if (event.key && event.key.length === 1) {
      typed = (typed + event.key.toLowerCase()).slice(-8);
      if (typed.indexOf("purr") !== -1) {
        typed = "";
        sparkleBurst();
        toast(reduceMotion ? "мяу" : "мяу ★ вы нашли секрет purrmeow!");
      }
    }
  });
})();
