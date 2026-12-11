/* ==========================================================================
   purrmeow tattoos — финальный интерактив в духе авторских сайтов нулевых (v8).
   • 4 скина (зелёный / ночь / зин / 1-bit) + динамическая пиксельная фавиконка
   • WebAudio 3-трековый чиптюн-синт + Canvas-эквалайзер + 8-бит клики (♪ SFX)
   • Единый лайтбокс с лупой 1:1 для работ и листов эскизов + кнопка «в запись»
   • Интерактивная шторка «свежее ↔ зажившее» (пост #63)
   • Мини-игрушка «Штампы на кальке» (#kalka) с экспортом PNG и переносом в запись
   • Тату-рулетка + конструктор сообщения для @sappyvamp + памятка-вкладыш
   • Перетаскиваемые пиксельные стикеры, режим ЭЛТ, патрулирующий котик, пасхалка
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

  /* ---------- WebAudio ядро: синт + тихие 8-бит клики (♪ SFX) ---------- */
  var audioCtx = null;
  var analyser = null;
  var masterGain = null;
  var freqData = null;
  var isPlaying = false;
  var sfxOn = false;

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
    g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + durSec + 0.02);
  }

  function playSfx(kind) {
    if (!sfxOn && !isPlaying) return;
    if (!initAudio()) return;
    if (audioCtx.state === "suspended") audioCtx.resume();
    if (kind === "click") {
      playTone(540, 0.032, "square", 0.16);
    } else if (kind === "open") {
      playTone(440, 0.04, "triangle", 0.18);
      setTimeout(function () { playTone(660, 0.05, "triangle", 0.16); }, 38);
    } else if (kind === "stamp") {
      playTone(210 + Math.random() * 65, 0.045, "triangle", 0.24);
    } else if (kind === "win") {
      playTone(523.25, 0.06, "square", 0.18);
      setTimeout(function () { playTone(659.25, 0.06, "square", 0.18); }, 65);
      setTimeout(function () { playTone(783.99, 0.11, "square", 0.2); }, 130);
    } else if (kind === "meow") {
      playTone(640, 0.06, "triangle", 0.22);
      setTimeout(function () { playTone(880, 0.08, "triangle", 0.18); }, 60);
    }
  }

  var sfxBtn = document.getElementById("sfx-toggle");
  if (sfxBtn) {
    sfxBtn.addEventListener("click", function () {
      sfxOn = !sfxOn;
      sfxBtn.classList.toggle("is-active", sfxOn);
      sfxBtn.setAttribute("aria-pressed", sfxOn ? "true" : "false");
      sfxBtn.textContent = sfxOn ? "♪ ON" : "♪ SFX";
      if (sfxOn) {
        playSfx("open");
        toast("8-бит клики интерфейса включены ♪");
      } else {
        toast("клики интерфейса выключены");
      }
    });
  }

  /* ---------- 4 скина + динамическая пиксельная фавиконка во вкладке ---------- */
  var THEME_COLORS = { green: "#189a18", night: "#0c0c10", zine: "#f1eee5", bit1: "#ff007f" };
  var SKIN_LABELS = {
    green: "родной зелёный ★",
    night: "ночная готика ☾",
    zine: "ксерокс-зин",
    bit1: "1-bit панк-растр ★"
  };
  var skinBtns = Array.prototype.slice.call(document.querySelectorAll("[data-skin-set]"));
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var favLink = document.getElementById("favicon-svg");

  function updateFavicon(skin) {
    if (!favLink) return;
    var bg = THEME_COLORS[skin] || "#189a18";
    var eye = skin === "bit1" ? "#ff007f" : "#fff54f";
    var pink = skin === "bit1" ? "#ff007f" : "#ff8fc8";
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">' +
      '<rect width="16" height="16" fill="' + bg + '"/>' +
      '<rect x="1" y="1" width="14" height="14" fill="#000"/>' +
      '<rect x="2" y="2" width="12" height="12" fill="#fff"/>' +
      '<rect x="3" y="3" width="2" height="2" fill="#000"/>' +
      '<rect x="11" y="3" width="2" height="2" fill="#000"/>' +
      '<rect x="3" y="5" width="10" height="6" fill="#000"/>' +
      '<rect x="5" y="11" width="6" height="2" fill="#000"/>' +
      '<rect x="7" y="6" width="2" height="1" fill="' + pink + '"/>' +
      '<rect x="5" y="7" width="1" height="1" fill="' + eye + '"/>' +
      '<rect x="10" y="7" width="1" height="1" fill="' + eye + '"/>' +
      '<rect x="7" y="9" width="2" height="1" fill="' + pink + '"/>' +
      '<rect x="6" y="10" width="1" height="1" fill="#fff"/>' +
      '<rect x="9" y="10" width="1" height="1" fill="#fff"/>' +
      '</svg>';
    favLink.href = "data:image/svg+xml," + encodeURIComponent(svg);
  }

  function applySkin(skin, announce) {
    var clean = (skin === "night" || skin === "zine" || skin === "bit1") ? skin : "green";
    if (clean === "green") document.documentElement.removeAttribute("data-skin");
    else document.documentElement.setAttribute("data-skin", clean);

    if (themeMeta) themeMeta.setAttribute("content", THEME_COLORS[clean]);
    updateFavicon(clean);
    skinBtns.forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-skin-set") === clean);
    });
    try { localStorage.setItem("purrmeow-skin", clean); } catch (e) {}
    if (announce) {
      playSfx("click");
      toast("скин: " + SKIN_LABELS[clean]);
    }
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

  /* ---------- мини-синт 2000-х + Canvas EQ ---------- */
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
      lead: [440, 523.25, 659.25, 523.25, 493.88, 659.25, 783.99, 659.25,
             392, 493.88, 587.33, 493.88, 349.23, 440, 523.25, 659.25],
      bass: [110, 0, 110, 0, 98, 0, 98, 0, 87.31, 0, 87.31, 0, 82.41, 0, 98, 0]
    },
    {
      name: "02. saratov_rain.mod",
      tempo: 280,
      wave: "triangle",
      lead: [329.63, 0, 392, 493.88, 440, 0, 392, 329.63,
             293.66, 0, 349.23, 440, 392, 0, 329.63, 0],
      bass: [82.41, 0, 0, 82.41, 110, 0, 0, 110, 73.42, 0, 0, 73.42, 98, 0, 0, 98]
    },
    {
      name: "03. purr_lullaby.mid",
      tempo: 245,
      wave: "sine",
      lead: [523.25, 659.25, 783.99, 659.25, 587.33, 739.99, 880, 739.99,
             659.25, 783.99, 987.77, 783.99, 523.25, 659.25, 783.99, 0],
      bass: [130.81, 0, 130.81, 0, 146.83, 0, 146.83, 0, 164.81, 0, 164.81, 0, 130.81, 0, 98, 0]
    }
  ];

  var trackIndex = 0;
  var stepIndex = 0;
  var stepTimer = null;
  var eqFrame = null;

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
    if (isPlaying && analyser && freqData) analyser.getByteFrequencyData(freqData);
    for (var i = 0; i < bars; i++) {
      var val = isPlaying && freqData
        ? Math.max(0.12, (freqData[i + 1] || 0) / 220)
        : (0.14 + ((i * 7 + trackIndex * 3) % 4) * 0.08);
      var bh = Math.max(2, Math.round(val * (h - 2)));
      synthCtx2d.fillStyle = i % 3 === 0 ? "#ff8fc8" : (i % 2 === 0 ? "#fff54f" : "#39ff14");
      synthCtx2d.fillRect(2 + i * (bw + gap), h - bh - 1, bw, bh);
    }
    if (isPlaying) eqFrame = window.requestAnimationFrame(drawEq);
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
    if (!initAudio()) { toast("браузер не поддерживает WebAudio"); return; }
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
      else { drawEq(); playSfx("click"); toast("выбран трек: " + TRACKS[trackIndex].name); }
    });
  }
  if (synthNextBtn) {
    synthNextBtn.addEventListener("click", function () {
      trackIndex = (trackIndex + 1) % TRACKS.length;
      stepIndex = 0;
      updateSynthUI();
      if (isPlaying) { clearTimeout(stepTimer); stepSynth(); toast("трек: " + TRACKS[trackIndex].name); }
      else { drawEq(); playSfx("click"); toast("выбран трек: " + TRACKS[trackIndex].name); }
    });
  }

  /* ---------- пауза бегущей строки ---------- */
  var ticker = document.getElementById("ticker");
  if (ticker) {
    ticker.addEventListener("click", function () {
      var paused = ticker.classList.toggle("is-paused");
      playSfx("click");
      toast(paused ? "бегущая строка на паузе" : "бегущая строка снова бежит ★");
    });
  }

  /* ---------- 2000s пиксельный шлейф искр за курсором ---------- */
  var sparkToggle = document.getElementById("spark-toggle");
  var sparksOn = !reduceMotion && finePointer;
  try { if (localStorage.getItem("purrmeow-sparks") === "0") sparksOn = false; } catch (e) {}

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
      playSfx("click");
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

  /* ---------- переключатель старого ЭЛТ-монитора (CRT) ---------- */
  var crtToggle = document.getElementById("crt-toggle");
  var crtOn = document.documentElement.getAttribute("data-crt") === "1";

  function syncCrtUI() {
    if (!crtToggle) return;
    crtToggle.classList.toggle("is-active", crtOn);
    crtToggle.setAttribute("aria-pressed", crtOn ? "true" : "false");
    crtToggle.textContent = crtOn ? "ЭЛТ ★" : "ЭЛТ";
  }
  syncCrtUI();

  if (crtToggle) {
    crtToggle.addEventListener("click", function () {
      crtOn = !crtOn;
      if (crtOn) document.documentElement.setAttribute("data-crt", "1");
      else document.documentElement.removeAttribute("data-crt");
      try { localStorage.setItem("purrmeow-crt", crtOn ? "1" : "0"); } catch (e) {}
      syncCrtUI();
      playSfx("click");
      toast(crtOn ? "режим ЭЛТ-монитора включён ★" : "режим ЭЛТ-монитора выключен");
    });
  }

  /* ---------- интерактивная шторка «свежее ↔ зажившее» ---------- */
  var compareBox = document.getElementById("compare-box");
  var compareRange = document.getElementById("compare-range");
  if (compareBox && compareRange) {
    var syncSplit = function () { compareBox.style.setProperty("--split", compareRange.value + "%"); };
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
        var currentDist = Math.abs((rs.top + rs.bottom) / 2 - mid);
        if (bestDist + 40 > currentDist) best = shown;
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

  Array.prototype.slice.call(document.querySelectorAll("[data-hint]")).forEach(function (el) {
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

  /* ---------- конструктор сообщения (общий мост для рулетки, лайтбокса и кальки) ---------- */
  var builder = document.getElementById("booking-builder");
  var previewEl = document.getElementById("builder-preview");
  var sendEl = document.getElementById("builder-send");
  var copyEl = document.getElementById("builder-copy");
  var bState = { place: "рука", size: "средний (8–15 см)", idea: "лист из канала", extra: "" };

  function buildBookingText() {
    var tail = bState.extra ? (" (" + bState.extra + ")") : "";
    return "Привет! Хочу набить тату в Саратове: " + bState.place + ", " + bState.size + ", " + bState.idea + tail + ".";
  }

  function syncBuilder() {
    var msg = buildBookingText();
    if (previewEl) previewEl.textContent = "«" + msg + "»";
    if (sendEl) sendEl.href = "https://t.me/sappyvamp?text=" + encodeURIComponent(msg);
  }

  function selectBuilderPill(groupName, val) {
    if (!builder) return;
    var grp = builder.querySelector('[data-bgroup="' + groupName + '"]');
    if (!grp) return;
    Array.prototype.slice.call(grp.querySelectorAll(".pill")).forEach(function (x) {
      x.classList.toggle("is-active", x.getAttribute("data-val") === val);
    });
  }

  function jumpToBuilderWith(extraText, ideaMode, notice) {
    if (ideaMode) {
      bState.idea = ideaMode;
      selectBuilderPill("idea", ideaMode);
    }
    bState.extra = extraText || "";
    syncBuilder();
    var target = builder || document.getElementById("zapis");
    if (target) {
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      if (builder) {
        builder.classList.add("is-flash");
        setTimeout(function () { builder.classList.remove("is-flash"); }, 900);
      }
    }
    playSfx("win");
    if (notice) toast(notice);
  }

  if (builder) {
    syncBuilder();
    Array.prototype.slice.call(builder.querySelectorAll("[data-bgroup]")).forEach(function (grp) {
      var key = grp.getAttribute("data-bgroup");
      var pills = Array.prototype.slice.call(grp.querySelectorAll(".pill"));
      pills.forEach(function (p) {
        p.addEventListener("click", function () {
          pills.forEach(function (x) { x.classList.toggle("is-active", x === p); });
          bState[key] = p.getAttribute("data-val") || "";
          if (key === "idea") bState.extra = "";
          syncBuilder();
          playSfx("click");
        });
      });
    });

    if (copyEl) {
      copyEl.addEventListener("click", function () {
        var msg = buildBookingText();
        playSfx("click");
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

  /* ---------- единый лайтбокс (работы + эскизы) с лупой 1:1 и кнопкой записи ---------- */
  var workFigures = Array.prototype.slice.call(document.querySelectorAll(".shot[data-caption]"));
  var sheetFigures = Array.prototype.slice.call(document.querySelectorAll(".sheet[data-caption]"));
  var dialog = document.getElementById("lightbox");
  var lbTitle = document.getElementById("lightbox-title");
  var lbImg = document.getElementById("lightbox-img");
  var lbCaption = document.getElementById("lightbox-caption");
  var lbMeta = document.getElementById("lightbox-meta");
  var lbCount = document.getElementById("lightbox-count");
  var lbLink = document.getElementById("lightbox-link");
  var lbBook = document.getElementById("lightbox-book");
  var btnClose = document.getElementById("lightbox-close");
  var btnZoom = document.getElementById("lightbox-zoom");
  var btnPrev = document.getElementById("lightbox-prev");
  var btnNext = document.getElementById("lightbox-next");
  var activeList = workFigures.slice();
  var current = 0;
  var currentData = null;
  var lastFocused = null;

  function visibleWorks() {
    var vis = workFigures.filter(function (f) { return !f.classList.contains("is-hidden"); });
    return vis.length ? vis : workFigures.slice();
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
      isSheet: fig.getAttribute("data-sheet") === "1",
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
    if (!dialog || !activeList.length) return;
    setZoom(false);
    current = (index + activeList.length) % activeList.length;
    currentData = figureData(activeList[current]);
    lbImg.src = currentData.src;
    lbImg.alt = currentData.alt;
    if (currentData.w && currentData.h) { lbImg.width = currentData.w; lbImg.height = currentData.h; }
    lbCaption.textContent = currentData.note ? (currentData.caption + " — " + currentData.note) : currentData.caption;
    lbCount.textContent = (current + 1) + " / " + activeList.length;
    lbLink.href = currentData.link;
    if (lbTitle) lbTitle.textContent = currentData.isSheet ? "★ просмотр эскиза" : "★ просмотр кадра";
    if (lbBook) lbBook.textContent = currentData.isSheet ? "хочу этот лист → записаться" : "хочу похожее → записаться";
    if (lbMeta) {
      lbMeta.textContent = [currentData.state, currentData.date, "пост #" + currentData.post].filter(Boolean).join(" · ");
    }
  }

  function openLightbox(fig, list) {
    activeList = list;
    var idx = activeList.indexOf(fig);
    if (idx === -1) idx = 0;
    if (!dialog || typeof dialog.showModal !== "function") {
      window.open(figureData(activeList[idx]).link, "_blank", "noopener");
      return;
    }
    lastFocused = document.activeElement;
    show(idx);
    dialog.showModal();
    document.body.classList.add("no-scroll");
    playSfx("open");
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
    if (btnClose) btnClose.addEventListener("click", function () { playSfx("click"); closeLightbox(); });
    if (btnPrev) btnPrev.addEventListener("click", function () { playSfx("click"); show(current - 1); });
    if (btnNext) btnNext.addEventListener("click", function () { playSfx("click"); show(current + 1); });
    if (btnZoom) btnZoom.addEventListener("click", function () { playSfx("click"); setZoom(!dialog.classList.contains("is-zoomed")); });
    if (lbImg) lbImg.addEventListener("click", function () { setZoom(!dialog.classList.contains("is-zoomed")); });

    if (lbBook) {
      lbBook.addEventListener("click", function () {
        var d = currentData;
        closeLightbox();
        if (!d) return;
        var extra = (d.isSheet ? "лист из поста #" : "референс из поста #") + d.post + " «" + d.caption + "»";
        var ideaMode = d.isSheet ? "лист из канала" : "придумаем вместе";
        jumpToBuilderWith(extra, ideaMode, "пост #" + d.post + " добавлен в сообщение для @sappyvamp ★");
      });
    }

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

  workFigures.forEach(function (fig) {
    var btn = fig.querySelector(".shot__btn");
    if (!btn) return;
    btn.addEventListener("click", function () { openLightbox(fig, visibleWorks()); });
  });

  sheetFigures.forEach(function (fig) {
    var btn = fig.querySelector(".sheet__btn");
    if (!btn) return;
    btn.addEventListener("click", function () { openLightbox(fig, sheetFigures); });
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
        tick();
        playSfx("click");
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
      playSfx("click");
      toast(isSheet ? "вид: контакт-лист фотоплёнки" : "вид: авторский коллаж");
    });
  });

  /* ---------- перетаскиваемые стикеры + клики по авторской графике ---------- */
  Array.prototype.slice.call(document.querySelectorAll("[data-msg]")).forEach(function (el) {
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
          if (didDrag) { playSfx("stamp"); toast("стикер переклеен ★"); }
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
    }

    el.addEventListener("click", function () {
      if (didDrag) { didDrag = false; return; }
      playSfx("click");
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
      playSfx("click");
    });
  }

  /* ---------- интерактивные значки в подвале ---------- */
  Array.prototype.slice.call(document.querySelectorAll("button.gbadge[data-badge]")).forEach(function (btn) {
    btn.addEventListener("click", function () {
      playSfx("click");
      var id = btn.getAttribute("data-badge");
      if (id === "res") {
        toast("ваш экран: " + window.innerWidth + "×" + window.innerHeight + " (на ЭЛТ 1024×768 было бы ещё трушнее)");
      } else if (id === "saratov") {
        toast("Саратов на связи ★ запись через @sappyvamp");
      } else if (id === "nezh") {
        toast("мрачная нежнятина ♡ колючки, звёзды, котики");
      } else if (id === "html") {
        toast("сделано руками и без шаблонов ★");
      } else if (id === "vamp") {
        toast("vampiric tattoo club ☾ приходите за зубками");
      }
    });
  });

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
        playSfx("win");
        toast(reduceMotion ? "мяу" : "мяу ★ вы нашли секрет purrmeow!");
      }
    }
  });

  /* ---------- «живая» вкладка браузера ---------- */
  var baseTitle = document.title;
  document.addEventListener("visibilitychange", function () {
    document.title = document.hidden ? "мяу... вернись за тату ♡" : baseTitle;
  });

  /* ---------- тату-рулетка («на что решиться?») ---------- */
  var rouletteEl = document.getElementById("roulette");
  var rouletteSpinBtn = document.getElementById("roulette-spin");
  var rouletteApplyBtn = document.getElementById("roulette-apply");
  var reelMotifEl = document.getElementById("reel-motif");
  var reelPlaceEl = document.getElementById("reel-place");
  var reelSizeEl = document.getElementById("reel-size");
  var rouletteNoteEl = document.getElementById("roulette-note");

  var R_MOTIFS = [
    "зубки", "терновое сердце", "кибер-котик", "мотылёк и цветы",
    "ножницы с бантом", "звёзды и котик", "зайка", "страшилка",
    "бабочка", "колючая ветка", "солнце и луна", "кинжал в шипах",
    "череп с крыльями", "паутинка и звёзды", "лотос с сердечком"
  ];
  var R_PLACES = [
    { label: "предплечье", pill: "рука" },
    { label: "рука", pill: "рука" },
    { label: "плечо", pill: "плечо" },
    { label: "голень", pill: "нога" },
    { label: "бедро", pill: "нога" },
    { label: "колено", pill: "нога" },
    { label: "спина", pill: "спина" },
    { label: "грудь", pill: "грудь" },
    { label: "ключица", pill: "грудь" },
    { label: "шея", pill: "шея" }
  ];
  var R_SIZES = [
    { label: "до 7 см", full: "мини (до 7 см)" },
    { label: "8–15 см", full: "средний (8–15 см)" },
    { label: "15+ см", full: "крупный (15+ см)" }
  ];

  var lastRoll = null;
  var rouletteBusy = false;
  function pickRand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  if (rouletteEl && rouletteSpinBtn) {
    rouletteSpinBtn.addEventListener("click", function () {
      if (rouletteBusy) return;
      rouletteBusy = true;
      rouletteEl.classList.add("is-spinning");
      rouletteSpinBtn.disabled = true;
      if (rouletteApplyBtn) rouletteApplyBtn.hidden = true;

      var totalSteps = reduceMotion ? 1 : 15;
      var step = 0;

      function nextSpin() {
        var m = pickRand(R_MOTIFS);
        var p = pickRand(R_PLACES);
        var s = pickRand(R_SIZES);
        if (reelMotifEl) reelMotifEl.textContent = m;
        if (reelPlaceEl) reelPlaceEl.textContent = p.label;
        if (reelSizeEl) reelSizeEl.textContent = s.label;
        if ((sfxOn || isPlaying) && audioCtx && audioCtx.state === "running") {
          playTone(260 + step * 28, 0.045, "square", 0.16);
        }
        step++;
        if (step < totalSteps) {
          setTimeout(nextSpin, 45 + step * 11);
        } else {
          lastRoll = { motif: m, place: p, size: s };
          rouletteBusy = false;
          rouletteEl.classList.remove("is-spinning");
          rouletteSpinBtn.disabled = false;
          if (rouletteNoteEl) rouletteNoteEl.textContent = "выпало: " + m + " · " + p.label + " · " + s.label + " ★";
          if (rouletteApplyBtn) rouletteApplyBtn.hidden = false;
          sparkleBurst();
          playSfx("win");
          toast("рулетка: " + m + " (" + p.label + ") ★");
        }
      }
      nextSpin();
    });

    if (rouletteApplyBtn) {
      rouletteApplyBtn.addEventListener("click", function () {
        if (!lastRoll) return;
        bState.place = lastRoll.place.label;
        bState.size = lastRoll.size.full;
        selectBuilderPill("place", lastRoll.place.pill);
        selectBuilderPill("size", lastRoll.size.full);
        jumpToBuilderWith("мотив из рулетки: " + lastRoll.motif, "придумаем вместе", "подставлено в сообщение для @sappyvamp ★");
      });
    }
  }

  /* ---------- карманная памятка «вкладыш от кассеты» ---------- */
  var memoTabs = Array.prototype.slice.call(document.querySelectorAll("[data-memo-tab]"));
  if (memoTabs.length) {
    function activateMemoTab(tab) {
      memoTabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !active;
      });
    }
    memoTabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () { playSfx("click"); activateMemoTab(tab); });
      tab.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          var next = memoTabs[(idx + 1) % memoTabs.length];
          activateMemoTab(next);
          next.focus();
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          var prev = memoTabs[(idx - 1 + memoTabs.length) % memoTabs.length];
          activateMemoTab(prev);
          prev.focus();
        }
      });
    });
  }

  /* ---------- мини-игрушка «Штампы на кальке» (#kalka) + перенос в запись ---------- */
  var stCanvas = document.getElementById("stencil-canvas");
  var stCtx = stCanvas ? stCanvas.getContext("2d") : null;
  var stHint = document.getElementById("stencil-hint");
  var stStat = document.getElementById("stencil-stat");
  var stUndo = document.getElementById("stencil-undo");
  var stClear = document.getElementById("stencil-clear");
  var stSave = document.getElementById("stencil-save");
  var stBook = document.getElementById("stencil-to-booking");
  var stTiltBtn = document.getElementById("stencil-tilt");

  if (stCanvas && stCtx) {
    var STAMP_SOURCES = {
      eye: "images/cut/eye-ink.webp",
      heart: "images/cut/heart-spikes-ink.webp",
      dagger: "images/cut/dagger-ink.webp",
      mooncat: "images/stickers/moon-cat.gif",
      butterfly: "images/stickers/skull-butterfly.gif",
      bunny: "images/stickers/bunny-sketches.gif",
      vampcat: "images/stickers/cat-saratov.gif",
      wireheart: "images/stickers/heart-nezh.gif"
    };
    var STAMP_LABELS = {};
    Array.prototype.slice.call(document.querySelectorAll("[data-stamp]")).forEach(function (btn) {
      STAMP_LABELS[btn.getAttribute("data-stamp")] = btn.getAttribute("data-label") || btn.textContent.trim();
    });

    var rawImages = {};
    var tintCache = {};
    Object.keys(STAMP_SOURCES).forEach(function (key) {
      var img = new Image();
      img.decoding = "async";
      img.src = STAMP_SOURCES[key];
      rawImages[key] = img;
    });

    var activeStamp = "eye";
    var activeInk = "purple";
    var activeScale = 1;
    var randomTilt = true;
    var placedStamps = [];

    function getTintedCanvas(key, inkMode) {
      var img = rawImages[key];
      if (!img || !img.complete || !img.naturalWidth) return null;
      if (inkMode === "color") return img;

      var cacheKey = key + ":" + inkMode;
      if (tintCache[cacheKey]) return tintCache[cacheKey];

      var off = document.createElement("canvas");
      off.width = img.naturalWidth;
      off.height = img.naturalHeight;
      var octx = off.getContext("2d");
      octx.drawImage(img, 0, 0);

      try {
        var idata = octx.getImageData(0, 0, off.width, off.height);
        var d = idata.data;
        var tr = inkMode === "purple" ? 75 : 14;
        var tg = inkMode === "purple" ? 29 : 14;
        var tb = inkMode === "purple" ? 150 : 18;
        var isSticker = (key === "mooncat" || key === "butterfly" || key === "bunny" || key === "vampcat" || key === "wireheart");

        for (var i = 0; i < d.length; i += 4) {
          var a = d[i + 3];
          if (a < 16) { d[i + 3] = 0; continue; }
          if (isSticker) {
            var lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            var darkness = Math.max(0, Math.min(1, (228 - lum) / 175));
            d[i] = tr; d[i + 1] = tg; d[i + 2] = tb;
            d[i + 3] = Math.round(a * Math.pow(darkness, 0.85));
          } else {
            d[i] = tr; d[i + 1] = tg; d[i + 2] = tb;
          }
        }
        octx.putImageData(idata, 0, 0);
        tintCache[cacheKey] = off;
        return off;
      } catch (e) {
        return img;
      }
    }

    function drawPaperBase(ctx, w, h) {
      ctx.fillStyle = "#f5efff";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(75, 29, 150, 0.12)";
      ctx.lineWidth = 1;
      for (var gx = 24; gx < w; gx += 24) {
        ctx.beginPath(); ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, h); ctx.stroke();
      }
      for (var gy = 24; gy < h; gy += 24) {
        ctx.beginPath(); ctx.moveTo(0, gy + 0.5); ctx.lineTo(w, gy + 0.5); ctx.stroke();
      }
      ctx.strokeStyle = "rgba(75, 29, 150, 0.55)";
      ctx.lineWidth = 2;
      var m = 14, L = 18;
      [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(function (c) {
        ctx.beginPath();
        ctx.moveTo(c[0], c[1] + c[3] * L);
        ctx.lineTo(c[0], c[1]);
        ctx.lineTo(c[0] + c[2] * L, c[1]);
        ctx.stroke();
      });
    }

    function drawVectorStamp(ctx, item) {
      var fill = item.ink === "purple" ? "#4b1d96" : (item.ink === "black" ? "#000000" : "#ff8fc8");
      var r = 34 * item.scale;
      ctx.beginPath();
      if (item.stamp === "spark") {
        var ir = r * 0.24;
        ctx.moveTo(0, -r); ctx.lineTo(ir, -ir);
        ctx.lineTo(r, 0); ctx.lineTo(ir, ir);
        ctx.lineTo(0, r); ctx.lineTo(-ir, ir);
        ctx.lineTo(-r, 0); ctx.lineTo(-ir, -ir);
        ctx.closePath();
      } else {
        for (var i = 0; i < 10; i++) {
          var ang = -Math.PI / 2 + i * Math.PI / 5;
          var rad = i % 2 === 0 ? r : r * 0.44;
          var px = Math.cos(ang) * rad;
          var py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }
      ctx.fillStyle = fill;
      ctx.fill();
      if (item.ink === "color") {
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#000000";
        ctx.stroke();
      }
    }

    function renderStencil(ctx, w, h, withSignature) {
      drawPaperBase(ctx, w, h);
      placedStamps.forEach(function (item) {
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(item.angle);
        if (item.stamp === "star" || item.stamp === "spark") {
          drawVectorStamp(ctx, item);
        } else {
          var src = getTintedCanvas(item.stamp, item.ink);
          if (src) {
            var baseH = item.stamp === "dagger" ? 164 : 118;
            var dh = baseH * item.scale;
            var dw = dh * (src.width / src.height);
            ctx.imageSmoothingEnabled = (item.stamp === "eye" || item.stamp === "heart" || item.stamp === "dagger");
            ctx.globalAlpha = item.ink === "purple" ? 0.92 : 1;
            ctx.drawImage(src, -dw / 2, -dh / 2, dw, dh);
          }
        }
        ctx.restore();
      });

      if (withSignature) {
        ctx.save();
        ctx.fillStyle = "#4b1d96";
        ctx.font = "bold 13px monospace";
        ctx.textAlign = "right";
        ctx.fillText("purrpurrmew.space ★", w - 18, h - 14);
        ctx.restore();
      }
    }

    function syncStencilUI() {
      renderStencil(stCtx, stCanvas.width, stCanvas.height, false);
      if (stHint) stHint.classList.toggle("is-gone", placedStamps.length > 0);
      if (stStat) {
        stStat.textContent = placedStamps.length === 0 ? "на кальке пусто" : ("штампов на листе: " + placedStamps.length);
      }
    }

    syncStencilUI();

    Object.keys(rawImages).forEach(function (k) {
      rawImages[k].addEventListener("load", function () {
        if (placedStamps.length > 0) syncStencilUI();
      });
    });

    stCanvas.addEventListener("pointerdown", function (e) {
      if (e.button && e.button !== 0) return;
      var rect = stCanvas.getBoundingClientRect();
      var x = (e.clientX - rect.left) * (stCanvas.width / rect.width);
      var y = (e.clientY - rect.top) * (stCanvas.height / rect.height);
      var angle = randomTilt ? ((Math.random() - 0.5) * 0.55) : 0;

      placedStamps.push({ stamp: activeStamp, ink: activeInk, scale: activeScale, x: x, y: y, angle: angle });
      syncStencilUI();
      playSfx("stamp");
    });

    Array.prototype.slice.call(document.querySelectorAll("[data-stamp]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeStamp = btn.getAttribute("data-stamp");
        Array.prototype.slice.call(document.querySelectorAll("[data-stamp]")).forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        playSfx("click");
      });
    });

    Array.prototype.slice.call(document.querySelectorAll("[data-ink]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeInk = btn.getAttribute("data-ink");
        Array.prototype.slice.call(document.querySelectorAll("[data-ink]")).forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        playSfx("click");
      });
    });

    Array.prototype.slice.call(document.querySelectorAll("[data-size]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeScale = parseFloat(btn.getAttribute("data-size")) || 1;
        Array.prototype.slice.call(document.querySelectorAll("[data-size]")).forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        playSfx("click");
      });
    });

    if (stTiltBtn) {
      stTiltBtn.addEventListener("click", function () {
        randomTilt = !randomTilt;
        stTiltBtn.classList.toggle("is-active", randomTilt);
        stTiltBtn.setAttribute("aria-pressed", randomTilt ? "true" : "false");
        stTiltBtn.textContent = randomTilt ? "криво" : "ровно";
        playSfx("click");
      });
    }

    if (stUndo) stUndo.addEventListener("click", function () {
      if (!placedStamps.length) return;
      placedStamps.pop();
      syncStencilUI();
      playSfx("click");
    });

    if (stClear) stClear.addEventListener("click", function () {
      if (!placedStamps.length) return;
      placedStamps = [];
      syncStencilUI();
      playSfx("click");
      toast("калька очищена ★");
    });

    if (stBook) stBook.addEventListener("click", function () {
      if (!placedStamps.length) {
        toast("сначала поставь хотя бы один штамп на кальку ★");
        return;
      }
      var seen = {};
      var motifs = [];
      placedStamps.forEach(function (it) {
        var lbl = STAMP_LABELS[it.stamp] || it.stamp;
        if (!seen[lbl]) { seen[lbl] = true; motifs.push(lbl); }
      });
      jumpToBuilderWith(
        "идея с кальки: " + motifs.join(", "),
        "придумаем вместе",
        "штампы с кальки перенесены в запись ★ (можно ещё скачать .png и прикрепить в чат)"
      );
    });

    if (stSave) stSave.addEventListener("click", function () {
      if (!placedStamps.length) {
        toast("сначала поставь хотя бы один штамп на кальку ★");
        return;
      }
      try {
        var out = document.createElement("canvas");
        out.width = stCanvas.width;
        out.height = stCanvas.height;
        renderStencil(out.getContext("2d"), out.width, out.height, true);
        var url = out.toDataURL("image/png");
        var a = document.createElement("a");
        a.href = url;
        a.download = "purrmeow-kalka.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        playSfx("win");
        toast("лист кальки сохранён в purrmeow-kalka.png ★");
      } catch (err) {
        toast("экспорт доступен при запуске через сервер (npm run dev / сайт)");
      }
    });
  }

  /* ---------- подсветка активной главы в боковой рельсе ---------- */
  var railDots = Array.prototype.slice.call(document.querySelectorAll(".rail__dot[data-sec]"));
  if (railDots.length) {
    var railTargets = railDots
      .map(function (a) { return { a: a, el: document.getElementById(a.getAttribute("data-sec")) }; })
      .filter(function (x) { return Boolean(x.el); });

    function updateRail() {
      var y = window.scrollY + window.innerHeight * 0.35;
      var active = railTargets[0];
      for (var i = 0; i < railTargets.length; i++) {
        var top = railTargets[i].el.getBoundingClientRect().top + window.scrollY;
        if (top <= y) active = railTargets[i];
      }
      railTargets.forEach(function (x) { x.a.classList.toggle("is-active", x === active); });
    }
    window.addEventListener("scroll", updateRail, { passive: true });
    updateRail();
  }

  /* ---------- патрулирующий пиксельный котик (purr-neko) ---------- */
  var nekoBtn = document.getElementById("neko-pet");
  var nekoImg = document.getElementById("neko-img");
  if (nekoBtn && nekoImg) {
    var nekoX = 32;
    var nekoDir = 1;
    var nekoSitting = reduceMotion;
    var nekoMeows = [
      "мяу ♡ приходи на тату!",
      "муррр ★ котик одобряет твой вкус",
      "мяу! ты погладил хранителя сайта ♡",
      "пуррр ☾ загляни в свободные листы",
      "мяу ★ попробуй скин «1-bit» или «ЭЛТ»"
    ];
    var meowIdx = 0;

    function syncNekoSprite() {
      var target = nekoSitting ? "images/stickers/neko-sit.gif" : "images/stickers/neko-walk.gif";
      if (nekoImg.getAttribute("src") !== target) nekoImg.setAttribute("src", target);
      nekoBtn.classList.toggle("is-left", nekoDir < 0);
    }
    syncNekoSprite();

    if (!reduceMotion) {
      var sitCounter = 0;
      setInterval(function () {
        if (!barWrap || !barWrap.classList.contains("is-shown")) return;
        if (nekoSitting) {
          sitCounter--;
          if (sitCounter <= 0) { nekoSitting = false; syncNekoSprite(); }
          return;
        }
        var maxX = Math.max(80, window.innerWidth - 150);
        nekoX += nekoDir * 4;
        if (nekoX >= maxX) { nekoX = maxX; nekoDir = -1; syncNekoSprite(); }
        else if (nekoX <= 16) { nekoX = 16; nekoDir = 1; syncNekoSprite(); }
        nekoBtn.style.left = nekoX + "px";

        if (Math.random() < 0.015) {
          nekoSitting = true;
          sitCounter = 26;
          syncNekoSprite();
        }
      }, 130);
    }

    nekoBtn.addEventListener("click", function () {
      nekoSitting = true;
      syncNekoSprite();
      nekoBtn.classList.add("is-hop");
      setTimeout(function () { nekoBtn.classList.remove("is-hop"); }, 220);
      playSfx("meow");
      toast(nekoMeows[meowIdx++ % nekoMeows.length]);
    });
  }
})();
