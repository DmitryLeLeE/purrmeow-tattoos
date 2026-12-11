/* ==========================================================================
   purrmeow tattoos — живой интерактив в духе авторских сайтов нулевых.
   • WebAudio 3-трековый чиптюн/готик-синт + пиксельный эквалайзер на Canvas
   • 4 скина (зелёный / ночь / зин / 1-bit) + переключаемый шлейф искр курсора
   • Интерактивная шторка «свежее ↔ зажившее» (пост #63)
   • Фильтр архива + режим «контакт-лист» + лайтбокс с лупой 1:1
   • Перетаскиваемые стикеры на странице
   • Конструктор сообщения для записи в @sappyvamp
   • Строка состояния в духе старого IE, локальный счётчик и пасхалка «purr»
   Без внешних библиотек.
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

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

  /* ---------- 4 скина страницы ---------- */
  var THEME_COLORS = { green: "#189a18", night: "#0c0c10", zine: "#f1eee5", bit1: "#ffffff" };
  var SKIN_LABELS = {
    green: "родной зелёный ★",
    night: "ночная готика ☾",
    zine: "ксерокс-зин",
    bit1: "1-bit панк-растр ★"
  };
  var skinBtns = Array.prototype.slice.call(document.querySelectorAll("[data-skin-set]"));
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function applySkin(skin, announce) {
    var clean = (skin === "night" || skin === "zine" || skin === "bit1") ? skin : "green";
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

  /* ---------- 2000s WebAudio Chiptune / Dark-Ambient Synth + Canvas EQ ---------- */
  var synthEl = document.getElementById("synth");
  var synthPlayBtn = document.getElementById("synth-play");
  var synthPrevBtn = document.getElementById("synth-prev");
  var synthNextBtn = document.getElementById("synth-next");
  var synthTrackEl = document.getElementById("synth-track");
  var synthCanvas = document.getElementById("synth-eq");
  var synthCtx2d = synthCanvas ? synthCanvas.getContext("2d") : null;

  var TRACKS = [
    {
      name: "01. night_needle.xm",
      tempo: 210,
      wave: "square",
      /* A minor dark-wave gothic arpeggio */
      lead: [440, 523.25, 659.25, 523.25, 493.88, 659.25, 783.99, 659.25,
             392, 493.88, 587.33, 493.88, 349.23, 440, 523.25, 659.25],
      bass: [110, 0, 110, 0, 98, 0, 98, 0, 87.31, 0, 87.31, 0, 82.41, 0, 98, 0]
    },
    {
      name: "02. saratov_rain.mod",
      tempo: 280,
      wave: "triangle",
      /* Melancholic lo-fi minor chime */
      lead: [329.63, 0, 392, 493.88, 440, 0, 392, 329.63,
             293.66, 0, 349.23, 440, 392, 0, 329.63, 0],
      bass: [82.41, 0, 0, 82.41, 110, 0, 0, 110, 73.42, 0, 0, 73.42, 98, 0, 0, 98]
    },
    {
      name: "03. purr_lullaby.mid",
      tempo: 245,
      wave: "sine",
      /* Music-box gothic lullaby */
      lead: [523.25, 659.25, 783.99, 659.25, 587.33, 739.99, 880, 739.99,
             659.25, 783.99, 987.77, 783.99, 523.25, 659.25, 783.99, 0],
      bass: [130.81, 0, 130.81, 0, 146.83, 0, 146.83, 0, 164.81, 0, 164.81, 0, 130.81, 0, 98, 0]
    }
  ];

  var audioCtx = null;
  var analyser = null;
  var masterGain = null;
  var freqData = null;
  var isPlaying = false;
  var trackIndex = 0;
  var stepIndex = 0;
  var stepTimer = null;
  var eqFrame = null;

  function initAudio() {
    if (audioCtx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    audioCtx = new AC();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64;
    freqData = new Uint8Array(analyser.frequencyBinCount);
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.085;
    masterGain.connect(analyser);
    analyser.connect(audioCtx.destination);
    return true;
  }

  function playTone(freq, durSec, type, gainVal) {
    if (!audioCtx || !masterGain || !freq) return;
    var now = audioCtx.currentTime;
    var osc = audioCtx.createOscillator();
    var g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + durSec + 0.02);
  }

  function stepSynth() {
    if (!isPlaying) return;
    var tr = TRACKS[trackIndex];
    var i = stepIndex % tr.lead.length;
    var dur = (tr.tempo / 1000) * 0.92;
    playTone(tr.lead[i], dur, tr.wave, 0.55);
    playTone(tr.bass[i], dur * 1.4, "sawtooth", 0.32);
    stepIndex++;
    stepTimer = setTimeout(stepSynth, tr.tempo);
  }

  function drawEq() {
    if (!synthCtx2d || !synthCanvas) return;
    var w = synthCanvas.width;
    var h = synthCanvas.height;
    synthCtx2d.fillStyle = "#0e0e12";
    synthCtx2d.fillRect(0, 0, w, h);

    var bars = 12;
    var bw = 4;
    var gap = 2;
    if (isPlaying && analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
    }
    for (var i = 0; i < bars; i++) {
      var val = 0.15;
      if (isPlaying && freqData) {
        val = Math.max(0.12, (freqData[i + 1] || 0) / 220);
      } else {
        val = 0.14 + ((i * 7 + trackIndex * 3) % 4) * 0.08;
      }
      var bh = Math.max(2, Math.round(val * (h - 2)));
      synthCtx2d.fillStyle = i % 3 === 0 ? "#ff8fc8" : (i % 2 === 0 ? "#fff54f" : "#39ff14");
      synthCtx2d.fillRect(2 + i * (bw + gap), h - bh - 1, bw, bh);
    }
    if (isPlaying) {
      eqFrame = window.requestAnimationFrame(drawEq);
    }
  }

  function updateSynthUI() {
    if (synthEl) synthEl.classList.toggle("is-playing", isPlaying);
    if (synthTrackEl) synthTrackEl.textContent = TRACKS[trackIndex].name;
    if (synthPlayBtn) {
      synthPlayBtn.textContent = isPlaying ? "■ STOP" : "▶ PLAY";
      synthPlayBtn.setAttribute("aria-pressed", isPlaying ? "true" : "false");
    }
  }

  function startSynth() {
    if (!initAudio()) {
      toast("браузер не поддерживает WebAudio");
      return;
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    isPlaying = true;
    clearTimeout(stepTimer);
    updateSynthUI();
    stepSynth();
    window.cancelAnimationFrame(eqFrame);
    drawEq();
    toast("играет: " + TRACKS[trackIndex].name);
  }

  function stopSynth() {
    isPlaying = false;
    clearTimeout(stepTimer);
    window.cancelAnimationFrame(eqFrame);
    updateSynthUI();
    drawEq();
  }

  if (synthPlayBtn) {
    drawEq();
    synthPlayBtn.addEventListener("click", function () {
      if (isPlaying) stopSynth();
      else startSynth();
    });
  }
  if (synthPrevBtn) {
    synthPrevBtn.addEventListener("click", function () {
      trackIndex = (trackIndex - 1 + TRACKS.length) % TRACKS.length;
      stepIndex = 0;
      updateSynthUI();
      if (isPlaying) { clearTimeout(stepTimer); stepSynth(); toast("трек: " + TRACKS[trackIndex].name); }
      else { drawEq(); toast("выбран трек: " + TRACKS[trackIndex].name); }
    });
  }
  if (synthNextBtn) {
    synthNextBtn.addEventListener("click", function () {
      trackIndex = (trackIndex + 1) % TRACKS.length;
      stepIndex = 0;
      updateSynthUI();
      if (isPlaying) { clearTimeout(stepTimer); stepSynth(); toast("трек: " + TRACKS[trackIndex].name); }
      else { drawEq(); toast("выбран трек: " + TRACKS[trackIndex].name); }
    });
  }

  /* ---------- пауза бегущей строки ---------- */
  var ticker = document.getElementById("ticker");
  if (ticker) {
    ticker.addEventListener("click", function () {
      var paused = ticker.classList.toggle("is-paused");
      toast(paused ? "бегущая строка на паузе" : "бегущая строка снова бежит ★");
    });
  }

  /* ---------- 2000s пиксельный шлейф искр за курсором ---------- */
  var sparkToggle = document.getElementById("spark-toggle");
  var sparksOn = !reduceMotion && finePointer;
  try {
    var savedSparks = localStorage.getItem("purrmeow-sparks");
    if (savedSparks === "0") sparksOn = false;
  } catch (e) {}

  function syncSparkBtn() {
    if (!sparkToggle) return;
    sparkToggle.classList.toggle("is-active", sparksOn);
    sparkToggle.setAttribute("aria-pressed", sparksOn ? "true" : "false");
    sparkToggle.textContent = sparksOn ? "✦ искры" : "✧ без искр";
  }
  syncSparkBtn();

  if (sparkToggle) {
    sparkToggle.addEventListener("click", function () {
      sparksOn = !sparksOn;
      try { localStorage.setItem("purrmeow-sparks", sparksOn ? "1" : "0"); } catch (e) {}
      syncSparkBtn();
      toast(sparksOn ? "шлейф искр включён ✦" : "шлейф искр выключен");
    });
  }

  if (finePointer && !reduceMotion) {
    var lastSparkAt = 0;
    var sparkColors = ["#fff54f", "#ff8fc8", "#ffffff"];
    var sparkIdx = 0;
    document.addEventListener("mousemove", function (e) {
      if (!sparksOn) return;
      var now = Date.now();
      if (now - lastSparkAt < 58) return;
      lastSparkAt = now;

      var svgNS = "http://www.w3.org/2000/svg";
      var svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 12 12");
      svg.setAttribute("class", "trail-dot");
      svg.style.left = (e.clientX + (Math.random() * 14 - 7)) + "px";
      svg.style.top = (e.clientY + (Math.random() * 14 - 7)) + "px";

      var path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", "M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z");
      path.setAttribute("fill", sparkColors[sparkIdx++ % sparkColors.length]);
      path.setAttribute("stroke", "#000");
      path.setAttribute("stroke-width", "1.1");
      svg.appendChild(path);
      document.body.appendChild(svg);
      setTimeout(function () { if (svg.parentNode) svg.parentNode.removeChild(svg); }, 560);
    }, { passive: true });
  }

  /* ---------- интерактивная шторка «свежее ↔ зажившее» ---------- */
  var compareBox = document.getElementById("compare-box");
  var compareRange = document.getElementById("compare-range");
  if (compareBox && compareRange) {
    var syncSplit = function () {
      compareBox.style.setProperty("--split", compareRange.value + "%");
    };
    compareRange.addEventListener("input", syncSplit);
    syncSplit();
  }

  /* ---------- живая строка состояния + IE-подсказки ---------- */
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
    if (btnZoom) btnZoom.addEventListener("click", function () { setZoom(!dialog.classList.contains("is-zoomed")); });
    if (lbImg) lbImg.addEventListener("click", function () { setZoom(!dialog.classList.contains("is-zoomed")); });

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

  /* ---------- фильтр архива + «коллаж / контакт-лист» ---------- */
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
          var isPinned = Boolean(shot.closest(".hero") || shot.closest(".compare-stage"));
          var kind = shot.getAttribute("data-kind") || "";
          var status = shot.getAttribute("data-status") || "";
          var match =
            mode === "all" ||
            (mode === "work" && kind === "work") ||
            (mode === "fresh" && status === "fresh") ||
            (mode === "healed" && status === "healed") ||
            (mode === "other" && (kind === "process" || kind === "mockup"));

          shot.classList.toggle("is-hidden", !isPinned && !match);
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
      var isSheet = btn.getAttribute("data-view") === "sheet";
      document.body.classList.toggle("view-sheet", isSheet);
      viewBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
      tick();
      toast(isSheet ? "вид: контакт-лист фотоплёнки" : "вид: авторский коллаж");
    });
  });

  /* ---------- перетаскиваемые стикеры + клики по авторской графике ---------- */
  var interactiveArt = Array.prototype.slice.call(document.querySelectorAll("[data-msg]"));
  interactiveArt.forEach(function (el) {
    var canDrag = finePointer && el.getAttribute("data-drag") === "1";
    var offsetX = 0;
    var offsetY = 0;
    var didDrag = false;

    if (canDrag) {
      el.addEventListener("pointerdown", function (e) {
        if (e.button !== 0) return;
        didDrag = false;
        var startX = e.clientX;
        var startY = e.clientY;
        var baseX = offsetX;
        var baseY = offsetY;
        el.classList.add("is-dragging");
        if (el.setPointerCapture) el.setPointerCapture(e.pointerId);

        var onMove = function (ev) {
          var dx = ev.clientX - startX;
          var dy = ev.clientY - startY;
          if (Math.abs(dx) > 4 || Math.abs(dy) > 4) didDrag = true;
          if (!didDrag) return;
          offsetX = baseX + dx;
          offsetY = baseY + dy;
          el.style.transform = "translate(" + offsetX + "px, " + offsetY + "px)";
        };
        var onUp = function (ev) {
          el.classList.remove("is-dragging");
          if (el.releasePointerCapture) { try { el.releasePointerCapture(ev.pointerId); } catch (err) {} }
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          if (didDrag) toast("стикер переклеен ★");
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
    }

    el.addEventListener("click", function () {
      if (didDrag) { didDrag = false; return; }
      toast(el.getAttribute("data-msg"));
      el.classList.add("is-popped");
      setTimeout(function () { el.classList.remove("is-popped"); }, 140);
    });
  });

  /* ---------- конструктор сообщения для записи ---------- */
  var builder = document.getElementById("booking-builder");
  var previewEl = document.getElementById("builder-preview");
  var sendEl = document.getElementById("builder-send");
  var copyEl = document.getElementById("builder-copy");
  var bState = { place: "рука", size: "средний (8–15 см)", idea: "лист из канала" };

  function buildBookingText() {
    return "Привет! Хочу набить тату в Саратове: " + bState.place + ", " + bState.size + ", " + bState.idea + ".";
  }

  function syncBuilder() {
    var msg = buildBookingText();
    if (previewEl) previewEl.textContent = "«" + msg + "»";
    if (sendEl) sendEl.href = "https://t.me/sappyvamp?text=" + encodeURIComponent(msg);
  }

  if (builder) {
    syncBuilder();
    var pillGroups = Array.prototype.slice.call(builder.querySelectorAll("[data-bgroup]"));
    pillGroups.forEach(function (grp) {
      var key = grp.getAttribute("data-bgroup");
      var pills = Array.prototype.slice.call(grp.querySelectorAll(".pill"));
      pills.forEach(function (p) {
        p.addEventListener("click", function () {
          pills.forEach(function (x) { x.classList.toggle("is-active", x === p); });
          bState[key] = p.getAttribute("data-val") || "";
          syncBuilder();
        });
      });
    });

    if (copyEl) {
      copyEl.addEventListener("click", function () {
        var msg = buildBookingText();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(msg).then(
            function () { toast("текст скопирован — можно вставлять в @sappyvamp ★"); },
            function () { toast("не удалось скопировать, нажми «отправить в Telegram»"); }
          );
        } else {
          toast("нажми «отправить в Telegram ↗» — текст подставится сам");
        }
      });
    }
  }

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
        toast("ручной HTML + кастомные шрифты PurrThorn & PurrPixel");
      } else if (id === "vamp") {
        toast("vampiric tattoo club ☾ приходите за зубками");
      }
    });
  });

  /* ---------- локальный счётчик визитов ---------- */
  var visitEl = document.getElementById("visit-num");
  if (visitEl) {
    var count = 1;
    try {
      count = (parseInt(localStorage.getItem("purrmeow-visits") || "0", 10) || 0) + 1;
      localStorage.setItem("purrmeow-visits", String(count));
    } catch (e) {}
    visitEl.textContent = String(count).padStart(4, "0");
  }

  /* ---------- пасхалка: наберите purr ---------- */
  function sparkleBurst() {
    if (reduceMotion) return;
    var colors = ["#fff54f", "#ff8fc8", "#ffffff"];
    for (var i = 0; i < 16; i++) {
      var svgNS = "http://www.w3.org/2000/svg";
      var svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 16 16");
      svg.setAttribute("class", "sparkle-burst");
      svg.style.left = (15 + Math.random() * 70) + "vw";
      svg.style.top = (20 + Math.random() * 60) + "vh";
      svg.style.setProperty("--dx", Math.round((Math.random() - 0.5) * 150) + "px");
      svg.style.setProperty("--dy", Math.round(-45 - Math.random() * 100) + "px");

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
