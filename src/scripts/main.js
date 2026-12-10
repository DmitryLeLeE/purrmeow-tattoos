/* ==========================================================================
   purrmeow tattoos — интерактив: галерея, счётчик, пасхалки.
   Без библиотек и без сервера: всё работает локально в браузере.
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- маленький тост ---------- */
  var toastEl = document.getElementById("toast");
  var toastTimer = null;
  function toast(message, ms) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("is-on");
    }, ms || 3200);
  }

  /* ---------- галерея + лайтбокс ---------- */
  var figures = Array.prototype.slice.call(document.querySelectorAll(".work[data-caption]"));
  var dialog = document.getElementById("lightbox");
  var lbImg = document.getElementById("lightbox-img");
  var lbCaption = document.getElementById("lightbox-caption");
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
      caption: fig.getAttribute("data-caption") || "",
      link: fig.getAttribute("data-link") || "https://t.me/purrpurrmew"
    };
  }

  function preload(index) {
    var data = figureData(index);
    if (data && data.src) {
      var im = new Image();
      im.src = data.src;
    }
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
    preload((current + 1) % figures.length);
    preload((current - 1 + figures.length) % figures.length);
  }

  function openLightbox(index) {
    if (!dialog || typeof dialog.showModal !== "function") {
      var data = figureData(index);
      window.open(data.link, "_blank", "noopener");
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
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) {
        var rect = dialog.getBoundingClientRect();
        var outside = event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom;
        if (outside) closeLightbox();
      }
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
    var btn = fig.querySelector(".work__btn");
    if (!btn) return;
    btn.addEventListener("click", function () { openLightbox(index); });
  });

  /* ---------- честный счётчик заходов ---------- */
  var counterBox = document.getElementById("counter-digits");
  var counterNote = document.querySelector(".counter__note");
  var resetBtn = document.getElementById("counter-reset");
  var KEY = "purrmeow_visits";

  function pad(value) {
    var str = String(Math.max(0, Math.min(999999, value)));
    while (str.length < 6) str = "0" + str;
    return str;
  }

  function renderCounter(value) {
    if (!counterBox) return;
    var digits = pad(value).split("");
    var spans = counterBox.querySelectorAll("span");
    for (var i = 0; i < spans.length; i += 1) spans[i].textContent = digits[i];
  }

  var visits = 1;
  var storageOk = true;
  try {
    var stored = parseInt(window.localStorage.getItem(KEY) || "0", 10);
    if (isNaN(stored) || stored < 0) stored = 0;
    var seen = window.sessionStorage.getItem(KEY + "_session") === "1";
    if (!seen) {
      stored += 1;
      window.localStorage.setItem(KEY, String(stored));
      window.sessionStorage.setItem(KEY + "_session", "1");
    }
    visits = stored || 1;
  } catch (error) {
    storageOk = false;
    visits = 1;
  }

  if (storageOk) {
    renderCounter(visits);
  } else if (counterBox) {
    counterBox.innerHTML = "<span>—</span><span>—</span><span>—</span><span>—</span><span>—</span><span>—</span>";
    if (counterNote) {
      counterNote.textContent = "браузер не разрешил посчитать заходы — но вы всё равно зашли, и это главное.";
    }
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      if (storageOk) {
        try {
          window.localStorage.setItem(KEY, "0");
          renderCounter(0);
          toast("счётчик обнулён. в этот заход вы всё равно первый ♡");
        } catch (error) {
          toast("не получилось обнулить — браузер запретил.");
        }
      } else {
        toast("тут нечего обнулять: браузер не даёт считать.");
      }
    });
  }

  /* ---------- пасхалки ---------- */
  var egg = document.getElementById("egg");
  var eggTimer = null;
  var eggCooling = false;

  function showEgg(word) {
    if (!egg || eggCooling) return;
    eggCooling = true;
    egg.querySelector("span").textContent = word;
    egg.classList.add("is-on");
    clearTimeout(eggTimer);
    eggTimer = setTimeout(function () {
      egg.classList.remove("is-on");
      setTimeout(function () { eggCooling = false; }, 400);
    }, 2200);
  }

  function spawnBats(count) {
    if (reduceMotion) return;
    var NS = "http://www.w3.org/2000/svg";
    for (var i = 0; i < count; i += 1) {
      var svg = document.createElementNS(NS, "svg");
      var use = document.createElementNS(NS, "use");
      use.setAttribute("href", "#i-bat");
      svg.setAttribute("viewBox", "0 0 64 40");
      svg.setAttribute("class", "fly-bat");
      svg.setAttribute("aria-hidden", "true");
      svg.appendChild(use);
      var startY = 10 + Math.random() * 70;
      var startX = -10;
      svg.style.left = startX + "vw";
      svg.style.top = startY + "vh";
      svg.style.width = (34 + Math.random() * 40) + "px";
      document.body.appendChild(svg);
      var endX = 110 + Math.random() * 10;
      var endY = startY + (Math.random() * 50 - 25);
      var duration = 2600 + Math.random() * 2200;
      var anim = svg.animate([
        { transform: "translate(0, 0) rotate(-8deg)", offset: 0 },
        { transform: "translate(45vw, -6vh) rotate(6deg)", offset: 0.45 },
        { transform: "translate(" + (endX - startX) + "vw, " + (endY - startY) + "vh) rotate(-12deg)", offset: 1 }
      ], { duration: duration, easing: "ease-in-out", delay: i * 180, fill: "forwards" });
      anim.onfinish = function (node) {
        return function () { node.remove(); };
      }(svg);
    }
  }

  var logo = document.querySelector(".logo-card");
  if (logo) {
    var logoClicks = 0;
    var logoTimer = null;
    logo.addEventListener("click", function () {
      logoClicks += 1;
      clearTimeout(logoTimer);
      logoTimer = setTimeout(function () { logoClicks = 0; }, 4000);
      if (logoClicks >= 7) {
        logoClicks = 0;
        showEgg("мур.");
        toast("секретная кошка найдена. мяу ♡");
      }
    });
  }

  var secret = document.getElementById("secret-btn");
  if (secret) {
    secret.addEventListener("click", function () {
      toast("я же просила.");
      spawnBats(5);
    });
  }

  var typed = "";
  document.addEventListener("keydown", function (event) {
    if (dialog && dialog.open) return;
    if (event.key && event.key.length === 1) {
      typed = (typed + event.key.toLowerCase()).slice(-8);
      if (typed.indexOf("purr") !== -1) {
        typed = "";
        showEgg("мяу!");
        toast("вы нашли секрет. вот вам летучие мыши.");
        spawnBats(6);
      }
    }
  });

  /* ---------- мелкие удобства ---------- */
  var yearTargets = document.querySelectorAll("[data-year]");
  yearTargets.forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Заголовок вкладки меняется, когда пользователь уходит на другую вкладку.
  var originalTitle = document.title;
  document.addEventListener("visibilitychange", function () {
    document.title = document.hidden ? "не уходи, тут татуировки ♡" : originalTitle;
  });
})();

