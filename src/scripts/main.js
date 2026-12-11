/* ==========================================================================
   purrmeow tattoos — финальный интерактив в духе авторских сайтов нулевых (v10).
   • 4 скина (зелёный / ночь / зин / 1-bit) + динамическая пиксельная фавиконка
   • WebAudio 3-трековый чиптюн-синт + Canvas-эквалайзер + 8-бит клики и машинка
   • Единый лайтбокс с панорамной лупой 1:1 (курсор + палец) и кнопкой «в запись»
   • Интерактивная шторка «свежее ↔ зажившее» с авто-подмигиванием и пресетами
   • Примерочная на коже и «Штампы на кальке» (#kalka): макеты, своё фото,
     multiply-режим, живой призрак штампа, колесо поворота, сдвиг, Ctrl+Z и PNG
   • Живой котик purr-neko с облачком мыслей по главам и режимом oneko (×2 клик)
   • Тату-рулетка + конструктор сообщения для @sappyvamp + памятка-вкладыш
   • Перетаскиваемые стикеры с памятью (мышь + тач) и секретное окно-пропуск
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

  /* ---------- WebAudio ядро: синт + 8-бит клики + жужжание машинки ---------- */
  var audioCtx = null;
  var analyser = null;
  var masterGain = null;
  var freqData = null;
  var isPlaying = false;
  var sfxOn = false;
  var lastBuzzAt = 0;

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

  function playMachineBuzz() {
    if (!sfxOn) return;
    var nowMs = Date.now();
    if (nowMs - lastBuzzAt < 650) return;
    lastBuzzAt = nowMs;
    if (!initAudio()) return;
    if (audioCtx.state === "suspended") audioCtx.resume();

    var now = audioCtx.currentTime;
    var dur = 0.165;
    var osc1 = audioCtx.createOscillator();
    var osc2 = audioCtx.createOscillator();
    var filter = audioCtx.createBiquadFilter();
    var gain = audioCtx.createGain();

    osc1.type = "sawtooth";
    osc1.frequency.setValueAtTime(112, now);
    osc1.frequency.linearRampToValueAtTime(118, now + dur * 0.5);
    osc1.frequency.linearRampToValueAtTime(106, now + dur);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(224, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(540, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.022);
    gain.gain.setValueAtTime(0.16, now + dur - 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  function playSfx(kind, arg) {
    if (kind === "buzz") { playMachineBuzz(); return; }
    if (!sfxOn && !isPlaying) return;
    if (!initAudio()) return;
    if (audioCtx.state === "suspended") audioCtx.resume();

    if (kind === "click") {
      playTone(540, 0.032, "square", 0.16);
    } else if (kind === "tick") {
      playTone(260 + (Number(arg) || 0) * 26, 0.042, "square", 0.16);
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
        toast("8-бит клики и звук машинки включены ♪");
      } else {
        toast("звуки интерфейса выключены");
      }
    });
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-buzz="1"]')).forEach(function (el) {
    if (finePointer) {
      el.addEventListener("mouseenter", function () { playSfx("buzz"); });
    }
    el.addEventListener("pointerdown", function () { playSfx("buzz"); });
  });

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

  function toggleCrt(silent) {
    crtOn = !crtOn;
    if (crtOn) document.documentElement.setAttribute("data-crt", "1");
    else document.documentElement.removeAttribute("data-crt");
    try { localStorage.setItem("purrmeow-crt", crtOn ? "1" : "0"); } catch (e) {}
    syncCrtUI();
    if (!silent) {
      playSfx("click");
      toast(crtOn ? "режим ЭЛТ-монитора включён ★" : "режим ЭЛТ-монитора выключен");
    }
  }
  syncCrtUI();

  if (crtToggle) {
    crtToggle.addEventListener("click", function () { toggleCrt(false); });
  }

  /* ---------- интерактивная шторка «свежее ↔ зажившее» + авто-подмигивание + пресеты ---------- */
  var compareBox = document.getElementById("compare-box");
  var compareRange = document.getElementById("compare-range");
  var comparePresets = Array.prototype.slice.call(document.querySelectorAll(".compare-preset[data-split]"));

  if (compareBox && compareRange) {
    var comparePeekFrame = null;
    var compareTouched = false;

    function syncPresetState(val) {
      var n = Number(val);
      comparePresets.forEach(function (btn) {
        var target = Number(btn.getAttribute("data-split"));
        var isMatch = (target >= 80 && n >= 78) ||
          (target <= 20 && n <= 22) ||
          (target === 50 && n > 22 && n < 78);
        btn.classList.toggle("is-active", isMatch);
      });
    }

    function setCompareSplit(val) {
      var clamped = Math.max(4, Math.min(96, Math.round(val)));
      compareRange.value = String(clamped);
      compareBox.style.setProperty("--split", clamped + "%");
      syncPresetState(clamped);
    }

    function stopComparePeek() {
      compareTouched = true;
      if (comparePeekFrame) {
        window.cancelAnimationFrame(comparePeekFrame);
        comparePeekFrame = null;
      }
    }

    compareRange.addEventListener("pointerdown", stopComparePeek);
    compareRange.addEventListener("input", function () {
      stopComparePeek();
      compareBox.style.setProperty("--split", compareRange.value + "%");
      syncPresetState(compareRange.value);
    });

    comparePresets.forEach(function (btn) {
      btn.addEventListener("click", function () {
        stopComparePeek();
        var target = Number(btn.getAttribute("data-split")) || 50;
        playSfx("click");
        if (reduceMotion) {
          setCompareSplit(target);
          return;
        }
        var startVal = Number(compareRange.value) || 52;
        var startAt = performance.now();
        var dur = 240;
        function stepPreset(now) {
          var t = Math.min(1, (now - startAt) / dur);
          var ease = 1 - Math.pow(1 - t, 3);
          setCompareSplit(startVal + (target - startVal) * ease);
          if (t < 1) comparePeekFrame = window.requestAnimationFrame(stepPreset);
          else comparePeekFrame = null;
        }
        comparePeekFrame = window.requestAnimationFrame(stepPreset);
      });
    });

    setCompareSplit(compareRange.value);

    if (!reduceMotion && typeof window.IntersectionObserver === "function") {
      var peekDone = false;
      var compareObs = new IntersectionObserver(function (entries) {
        if (peekDone || compareTouched) return;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting || peekDone || compareTouched) return;
          peekDone = true;
          compareObs.disconnect();
          var startAt = performance.now();
          var dur = 1350;
          function animatePeek(now) {
            if (compareTouched) return;
            var t = Math.min(1, (now - startAt) / dur);
            var wave = Math.sin(t * Math.PI * 2) * (1 - t * 0.25);
            setCompareSplit(52 - wave * 24);
            if (t < 1) comparePeekFrame = window.requestAnimationFrame(animatePeek);
            else { setCompareSplit(52); comparePeekFrame = null; }
          }
          comparePeekFrame = window.requestAnimationFrame(animatePeek);
        });
      }, { threshold: 0.55 });
      compareObs.observe(compareBox);
    }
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

  /* ---------- конструктор сообщения (общий мост для рулетки, лайтбокса, кальки и пропуска) ---------- */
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

  /* ---------- единый лайтбокс (работы + эскизы) с панорамной лупой 1:1 ---------- */
  var workFigures = Array.prototype.slice.call(document.querySelectorAll(".shot[data-caption]"));
  var sheetFigures = Array.prototype.slice.call(document.querySelectorAll(".sheet[data-caption]"));
  var dialog = document.getElementById("lightbox");
  var lbTitle = document.getElementById("lightbox-title");
  var lbViewport = document.getElementById("lightbox-viewport");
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
  var panX = 0;
  var panY = 0;
  var lbDragged = false;

  function visibleWorks() {
    var vis = workFigures.filter(function (f) { return !f.classList.contains("is-hidden"); });
    return vis.length ? vis : workFigures.slice();
  }

  function applyZoomTransform() {
    if (!lbImg || !dialog) return;
    if (!dialog.classList.contains("is-zoomed")) {
      lbImg.style.transform = "";
      lbImg.style.transformOrigin = "50% 50%";
      return;
    }
    if (finePointer) {
      lbImg.style.transform = "scale(2.15)";
    } else {
      lbImg.style.transformOrigin = "50% 50%";
      lbImg.style.transform = "translate(" + panX + "px, " + panY + "px) scale(2.15)";
    }
  }

  function setZoom(on) {
    if (!dialog) return;
    panX = 0;
    panY = 0;
    dialog.classList.toggle("is-zoomed", Boolean(on));
    if (btnZoom) {
      btnZoom.setAttribute("aria-pressed", on ? "true" : "false");
      btnZoom.textContent = on ? "уменьшить" : "лупа 1:1";
    }
    if (lbImg) lbImg.style.transformOrigin = "50% 50%";
    applyZoomTransform();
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
    dialog.addEventListener("click", function (e) {
      if (e.target !== dialog) return;
      var r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        playSfx("click");
        closeLightbox();
      }
    });
    if (btnPrev) btnPrev.addEventListener("click", function () { playSfx("click"); show(current - 1); });
    if (btnNext) btnNext.addEventListener("click", function () { playSfx("click"); show(current + 1); });
    if (btnZoom) btnZoom.addEventListener("click", function () { playSfx("click"); setZoom(!dialog.classList.contains("is-zoomed")); });

    if (lbViewport && lbImg) {
      lbViewport.addEventListener("mousemove", function (e) {
        if (!finePointer || !dialog.classList.contains("is-zoomed")) return;
        var rect = lbViewport.getBoundingClientRect();
        var px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        var py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        lbImg.style.transformOrigin = (px * 100).toFixed(1) + "% " + (py * 100).toFixed(1) + "%";
      });

      var panStart = null;
      lbViewport.addEventListener("pointerdown", function (e) {
        if (finePointer || !dialog.classList.contains("is-zoomed")) return;
        lbDragged = false;
        panStart = { x: e.clientX, y: e.clientY, bx: panX, by: panY };
        if (lbViewport.setPointerCapture) lbViewport.setPointerCapture(e.pointerId);
      });
      lbViewport.addEventListener("pointermove", function (e) {
        if (!panStart) return;
        var dx = e.clientX - panStart.x;
        var dy = e.clientY - panStart.y;
        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) lbDragged = true;
        var maxX = Math.max(120, lbImg.offsetWidth * 0.6);
        var maxY = Math.max(120, lbImg.offsetHeight * 0.6);
        panX = Math.max(-maxX, Math.min(maxX, panStart.bx + dx));
        panY = Math.max(-maxY, Math.min(maxY, panStart.by + dy));
        applyZoomTransform();
      });
      var endPan = function () { panStart = null; };
      lbViewport.addEventListener("pointerup", endPan);
      lbViewport.addEventListener("pointercancel", endPan);

      lbImg.addEventListener("click", function (e) {
        if (lbDragged) { lbDragged = false; return; }
        var willZoom = !dialog.classList.contains("is-zoomed");
        setZoom(willZoom);
        if (willZoom && finePointer) {
          var rect = lbViewport.getBoundingClientRect();
          var px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          var py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
          lbImg.style.transformOrigin = (px * 100).toFixed(1) + "% " + (py * 100).toFixed(1) + "%";
        }
      });
    }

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

  /* ---------- перетаскиваемые стикеры с памятью (мышь + долгий тап) ---------- */
  var STICKER_KEY = "purrmeow-stickers";
  var savedStickers = {};
  try {
    var rawSt = localStorage.getItem(STICKER_KEY);
    if (rawSt) savedStickers = JSON.parse(rawSt) || {};
  } catch (e) { savedStickers = {}; }

  var resetStickersBtn = document.getElementById("reset-stickers");
  var stickerResetters = [];

  function saveStickers() {
    try { localStorage.setItem(STICKER_KEY, JSON.stringify(savedStickers)); } catch (e) {}
    if (resetStickersBtn) resetStickersBtn.hidden = Object.keys(savedStickers).length === 0;
  }
  if (resetStickersBtn) resetStickersBtn.hidden = Object.keys(savedStickers).length === 0;

  Array.prototype.slice.call(document.querySelectorAll("[data-msg]")).forEach(function (el) {
    var isDraggable = el.getAttribute("data-drag") === "1";
    var stId = el.getAttribute("data-sticker-id") || "";
    var offsetX = 0;
    var offsetY = 0;
    var didDrag = false;

    function applySavedStickerPos() {
      if (!isDraggable || !stId || !savedStickers[stId]) return;
      var pos = window.getComputedStyle(el).position;
      if (pos === "static") {
        el.style.transform = "";
        return;
      }
      offsetX = Number(savedStickers[stId].x) || 0;
      offsetY = Number(savedStickers[stId].y) || 0;
      el.style.transform = "translate(" + offsetX + "px, " + offsetY + "px)";
    }
    applySavedStickerPos();
    if (isDraggable && stId) {
      window.addEventListener("resize", applySavedStickerPos);
    }

    if (isDraggable) {
      stickerResetters.push(function () {
        offsetX = 0;
        offsetY = 0;
        el.style.transform = "";
      });

      el.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        didDrag = false;
        var startX = e.clientX;
        var startY = e.clientY;
        var baseX = offsetX;
        var baseY = offsetY;
        var armed = e.pointerType === "mouse";
        var holdTimer = null;

        if (!armed) {
          holdTimer = setTimeout(function () {
            armed = true;
            el.classList.add("is-dragging");
            if (el.setPointerCapture) { try { el.setPointerCapture(e.pointerId); } catch (err) {} }
          }, 180);
        } else {
          el.classList.add("is-dragging");
          if (el.setPointerCapture) { try { el.setPointerCapture(e.pointerId); } catch (err) {} }
        }

        var onMove = function (ev) {
          var dx = ev.clientX - startX;
          var dy = ev.clientY - startY;
          if (!armed) {
            if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
              clearTimeout(holdTimer);
              cleanup();
            }
            return;
          }
          if (Math.abs(dx) > 4 || Math.abs(dy) > 4) didDrag = true;
          if (!didDrag) return;
          if (ev.cancelable) ev.preventDefault();
          offsetX = baseX + dx;
          offsetY = baseY + dy;
          el.style.transform = "translate(" + offsetX + "px, " + offsetY + "px)";
        };

        var cleanup = function () {
          clearTimeout(holdTimer);
          el.classList.remove("is-dragging");
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
        };

        var onUp = function (ev) {
          if (el.releasePointerCapture) { try { el.releasePointerCapture(ev.pointerId); } catch (err) {} }
          cleanup();
          if (didDrag) {
            if (stId) {
              savedStickers[stId] = { x: Math.round(offsetX), y: Math.round(offsetY) };
              saveStickers();
            }
            playSfx("stamp");
            toast("стикер переклеен и запомнен ★");
          }
        };

        window.addEventListener("pointermove", onMove, { passive: false });
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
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

  if (resetStickersBtn) {
    resetStickersBtn.addEventListener("click", function () {
      savedStickers = {};
      saveStickers();
      stickerResetters.forEach(function (fn) { fn(); });
      playSfx("click");
      toast("все стикеры вернулись на свои места ★");
    });
  }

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

  /* ---------- пасхалка: секретное окно VAMPIRIC_CLUB.EXE ---------- */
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

  var clubWin = document.getElementById("club-win");
  var clubBar = document.getElementById("club-bar");
  var clubClose = document.getElementById("club-close");
  var clubCodeEl = document.getElementById("club-code");
  var clubMetaEl = document.getElementById("club-meta");
  var clubAttachBtn = document.getElementById("club-attach");
  var clubCrtBtn = document.getElementById("club-crt");
  var clubPassCode = "";

  function getClubCode() {
    if (clubPassCode) return clubPassCode;
    try { clubPassCode = localStorage.getItem("purrmeow-club-code") || ""; } catch (e) {}
    if (!clubPassCode) {
      var num = String(1000 + Math.floor(Math.random() * 8999));
      clubPassCode = "PURR-" + num;
      try { localStorage.setItem("purrmeow-club-code", clubPassCode); } catch (e) {}
    }
    return clubPassCode;
  }

  function openClubWindow() {
    sparkleBurst();
    playSfx("win");
    var code = getClubCode();
    if (!clubWin || typeof clubWin.showModal !== "function") {
      toast("мяу ★ секретный пропуск: " + code);
      return;
    }
    if (clubCodeEl) clubCodeEl.textContent = code;
    if (clubMetaEl) {
      var curSkin = document.documentElement.getAttribute("data-skin") || "green";
      clubMetaEl.textContent = window.innerWidth + "×" + window.innerHeight + " · " + curSkin;
    }
    clubWin.style.transform = "";
    if (!clubWin.open) {
      clubWin.showModal();
      document.body.classList.add("no-scroll");
    }
  }

  if (clubWin) {
    clubWin.addEventListener("close", function () {
      document.body.classList.remove("no-scroll");
    });
    if (clubClose) {
      clubClose.addEventListener("click", function () {
        playSfx("click");
        clubWin.close();
      });
    }
    clubWin.addEventListener("click", function (e) {
      if (e.target !== clubWin) return;
      var r = clubWin.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        playSfx("click");
        clubWin.close();
      }
    });
    if (clubAttachBtn) {
      clubAttachBtn.addEventListener("click", function () {
        var code = getClubCode();
        clubWin.close();
        jumpToBuilderWith("секретный пропуск " + code, null, "пропуск " + code + " добавлен в сообщение для @sappyvamp ★");
      });
    }
    if (clubCrtBtn) {
      clubCrtBtn.addEventListener("click", function () {
        toggleCrt(false);
      });
    }
    if (clubBar && finePointer) {
      var cwX = 0;
      var cwY = 0;
      clubWin.addEventListener("close", function () { cwX = 0; cwY = 0; clubWin.style.transform = ""; });
      clubBar.addEventListener("pointerdown", function (e) {
        if (e.target.closest("button") || e.button !== 0) return;
        var sx = e.clientX;
        var sy = e.clientY;
        var bx = cwX;
        var by = cwY;
        var onMove = function (ev) {
          cwX = bx + (ev.clientX - sx);
          cwY = by + (ev.clientY - sy);
          clubWin.style.transform = "translate(" + cwX + "px, " + cwY + "px)";
        };
        var onUp = function () {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
    }
  }

  /* ---------- интерактивные значки в подвале (+ ×3 секрет) ---------- */
  var secretBadgeClicks = { res: 0, html: 0 };
  Array.prototype.slice.call(document.querySelectorAll("button.gbadge[data-badge]")).forEach(function (btn) {
    btn.addEventListener("click", function () {
      playSfx("click");
      var id = btn.getAttribute("data-badge");
      if (id === "res" || id === "html") {
        secretBadgeClicks[id] = (secretBadgeClicks[id] || 0) + 1;
        if (secretBadgeClicks[id] >= 3) {
          secretBadgeClicks[id] = 0;
          openClubWindow();
          return;
        }
        if (secretBadgeClicks[id] === 2) {
          toast("ещё один клик — и откроется секретное окно ★");
          return;
        }
      }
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

  var typed = "";
  document.addEventListener("keydown", function (event) {
    if ((dialog && dialog.open) || (clubWin && clubWin.open)) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key && event.key.length === 1) {
      typed = (typed + event.key.toLowerCase()).slice(-8);
      if (typed.indexOf("purr") !== -1) {
        typed = "";
        openClubWindow();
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
        playSfx("tick", step);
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

  /* ---------- примерочная на коже и «Штампы на кальке» (#kalka) ---------- */
  var stCanvas = document.getElementById("stencil-canvas");
  var stCtx = stCanvas ? stCanvas.getContext("2d") : null;
  var stHint = document.getElementById("stencil-hint");
  var stStat = document.getElementById("stencil-stat");
  var stUndo = document.getElementById("stencil-undo");
  var stClear = document.getElementById("stencil-clear");
  var stSave = document.getElementById("stencil-save");
  var stBook = document.getElementById("stencil-to-booking");
  var stTiltBtn = document.getElementById("stencil-tilt");
  var stMoveBtn = document.getElementById("stencil-move");
  var stUpload = document.getElementById("stencil-upload");
  var stRotL = document.getElementById("stencil-rot-l");
  var stRotR = document.getElementById("stencil-rot-r");
  var stAngEl = document.getElementById("stencil-ang");
  var stScaleDown = document.getElementById("stencil-scale-down");
  var stScaleUp = document.getElementById("stencil-scale-up");
  var stFlipBtn = document.getElementById("stencil-flip");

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
    var BG_SOURCES = {
      chest: "images/mockups/mock-chest.webp",
      back: "images/mockups/mock-back.webp",
      belly: "images/mockups/mock-belly.webp"
    };
    var BG_BOOK_META = {
      paper: { label: "калька", pill: "" },
      chest: { label: "примерка на груди", pill: "грудь" },
      back: { label: "примерка на спине", pill: "спина" },
      belly: { label: "примерка на животе", pill: "" },
      custom: { label: "примерка на своём фото", pill: "" }
    };

    var STAMP_LABELS = {};
    Array.prototype.slice.call(document.querySelectorAll("[data-stamp]")).forEach(function (btn) {
      STAMP_LABELS[btn.getAttribute("data-stamp")] = btn.getAttribute("data-label") || btn.textContent.trim();
    });

    var rawImages = {};
    var bgImages = {};
    var customBgImg = null;
    var tintCache = {};

    Object.keys(STAMP_SOURCES).forEach(function (key) {
      var img = new Image();
      img.decoding = "async";
      img.src = STAMP_SOURCES[key];
      rawImages[key] = img;
    });

    function ensureBgImage(key) {
      if (!BG_SOURCES[key] || bgImages[key]) return;
      var img = new Image();
      img.decoding = "async";
      img.onload = function () { syncStencilUI(); };
      img.src = BG_SOURCES[key];
      bgImages[key] = img;
    }

    var activeStamp = "eye";
    var activeInk = "purple";
    var activeBg = "paper";
    var activeScale = 1;
    var randomTilt = true;
    var manualDeg = 0;
    var moveMode = false;
    var activeFlip = false;
    var placedStamps = [];
    var hoverPos = null;
    var draggingStamp = null;
    var dragOffset = { x: 0, y: 0 };
    var canvasArmed = false;

    function syncAngleReadout() {
      if (stAngEl) stAngEl.textContent = randomTilt ? "авто" : (manualDeg + "°");
      if (stTiltBtn) {
        stTiltBtn.classList.toggle("is-active", randomTilt);
        stTiltBtn.setAttribute("aria-pressed", randomTilt ? "true" : "false");
        stTiltBtn.textContent = randomTilt ? "криво" : "ровно";
      }
    }

    function syncSizeButtons() {
      Array.prototype.slice.call(document.querySelectorAll("[data-size]")).forEach(function (b) {
        var v = parseFloat(b.getAttribute("data-size"));
        b.classList.toggle("is-active", Math.abs(v - activeScale) < 0.06);
      });
    }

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
      var bgImg = activeBg === "custom" ? customBgImg : (activeBg !== "paper" ? bgImages[activeBg] : null);
      if (bgImg && bgImg.complete && bgImg.naturalWidth) {
        ctx.fillStyle = "#121218";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "rgba(255, 143, 200, 0.08)";
        ctx.lineWidth = 1;
        for (var gx = 24; gx < w; gx += 24) {
          ctx.beginPath(); ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, h); ctx.stroke();
        }
        for (var gy = 24; gy < h; gy += 24) {
          ctx.beginPath(); ctx.moveTo(0, gy + 0.5); ctx.lineTo(w, gy + 0.5); ctx.stroke();
        }

        var pad = 16;
        var availW = w - pad * 2;
        var availH = h - pad * 2;
        var ratio = Math.min(availW / bgImg.naturalWidth, availH / bgImg.naturalHeight);
        var dw = Math.round(bgImg.naturalWidth * ratio);
        var dh = Math.round(bgImg.naturalHeight * ratio);
        var dx = Math.round((w - dw) / 2);
        var dy = Math.round((h - dh) / 2);

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(dx - 4, dy - 4, dw + 8, dh + 8);
        ctx.drawImage(bgImg, dx, dy, dw, dh);
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 2;
        ctx.strokeRect(dx - 4, dy - 4, dw + 8, dh + 8);
        return;
      }

      ctx.fillStyle = "#f5efff";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(75, 29, 150, 0.12)";
      ctx.lineWidth = 1;
      for (var px = 24; px < w; px += 24) {
        ctx.beginPath(); ctx.moveTo(px + 0.5, 0); ctx.lineTo(px + 0.5, h); ctx.stroke();
      }
      for (var py = 24; py < h; py += 24) {
        ctx.beginPath(); ctx.moveTo(0, py + 0.5); ctx.lineTo(w, py + 0.5); ctx.stroke();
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

    function drawStampItem(ctx, item, isGhost) {
      var onPhoto = activeBg !== "paper";
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.angle);
      if (item.flip) ctx.scale(-1, 1);
      if (onPhoto && item.ink !== "color" && !isGhost) {
        ctx.globalCompositeOperation = "multiply";
      }
      if (isGhost) {
        ctx.globalAlpha = 0.44;
      } else if (onPhoto) {
        ctx.globalAlpha = item.ink === "purple" ? 0.84 : (item.ink === "black" ? 0.88 : 0.96);
      } else {
        ctx.globalAlpha = item.ink === "purple" ? 0.92 : 1;
      }

      if (item.stamp === "star" || item.stamp === "spark") {
        drawVectorStamp(ctx, item);
      } else {
        var src = getTintedCanvas(item.stamp, item.ink);
        if (src) {
          var baseH = item.stamp === "dagger" ? 164 : 118;
          var dh = baseH * item.scale;
          var dw = dh * (src.width / src.height);
          ctx.imageSmoothingEnabled = (item.stamp === "eye" || item.stamp === "heart" || item.stamp === "dagger");
          ctx.drawImage(src, -dw / 2, -dh / 2, dw, dh);
        }
      }

      if (isGhost || item === draggingStamp) {
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = isGhost ? 0.65 : 0.9;
        ctx.strokeStyle = onPhoto ? "#fff54f" : "#4b1d96";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = isGhost ? 1.5 : 2;
        var boxR = 28 * item.scale;
        ctx.strokeRect(-boxR, -boxR, boxR * 2, boxR * 2);
      }
      ctx.restore();
    }

    function renderStencil(ctx, w, h, withSignature) {
      drawPaperBase(ctx, w, h);
      placedStamps.forEach(function (item) { drawStampItem(ctx, item, false); });

      if (!withSignature && hoverPos && !draggingStamp && !moveMode && finePointer) {
        drawStampItem(ctx, {
          stamp: activeStamp,
          ink: activeInk,
          scale: activeScale,
          x: hoverPos.x,
          y: hoverPos.y,
          angle: randomTilt ? 0 : (manualDeg * Math.PI / 180),
          flip: activeFlip
        }, true);
      }

      if (withSignature) {
        ctx.save();
        ctx.fillStyle = activeBg === "paper" ? "#4b1d96" : "#fff54f";
        ctx.font = "bold 13px monospace";
        ctx.textAlign = "right";
        ctx.fillText("purrpurrmew.space ★", w - 18, h - 14);
        ctx.restore();
      }
    }

    function syncStencilUI() {
      renderStencil(stCtx, stCanvas.width, stCanvas.height, false);
      if (stHint) stHint.classList.toggle("is-gone", placedStamps.length > 0 || activeBg !== "paper");
      if (stStat) {
        var bgLbl = (BG_BOOK_META[activeBg] || BG_BOOK_META.paper).label;
        if (placedStamps.length === 0) {
          stStat.textContent = "фон: " + bgLbl + " · кликни, чтобы поставить штамп";
        } else {
          stStat.textContent = "штампов: " + placedStamps.length + " · фон: " + bgLbl + " · Ctrl+Z отмена";
        }
      }
    }

    function canvasPoint(e) {
      var rect = stCanvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (stCanvas.width / rect.width),
        y: (e.clientY - rect.top) * (stCanvas.height / rect.height)
      };
    }

    function findHitStamp(pt) {
      for (var i = placedStamps.length - 1; i >= 0; i--) {
        var it = placedStamps[i];
        var hitR = Math.max(36, 54 * it.scale);
        var dx = pt.x - it.x;
        var dy = pt.y - it.y;
        if (dx * dx + dy * dy <= hitR * hitR) return it;
      }
      return null;
    }

    syncAngleReadout();
    syncSizeButtons();
    syncStencilUI();

    Object.keys(rawImages).forEach(function (k) {
      rawImages[k].addEventListener("load", function () {
        if (placedStamps.length > 0 || hoverPos) syncStencilUI();
      });
    });

    stCanvas.addEventListener("pointermove", function (e) {
      var pt = canvasPoint(e);
      if (draggingStamp) {
        draggingStamp.x = pt.x - dragOffset.x;
        draggingStamp.y = pt.y - dragOffset.y;
        syncStencilUI();
        return;
      }
      if (e.pointerType === "mouse") {
        hoverPos = pt;
        syncStencilUI();
      }
    });

    stCanvas.addEventListener("pointerleave", function () {
      hoverPos = null;
      canvasArmed = false;
      if (!draggingStamp) syncStencilUI();
    });

    stCanvas.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      canvasArmed = true;
      var pt = canvasPoint(e);
      if (stCanvas.setPointerCapture) { try { stCanvas.setPointerCapture(e.pointerId); } catch (err) {} }

      if (moveMode) {
        var hit = findHitStamp(pt);
        if (hit) {
          draggingStamp = hit;
          dragOffset = { x: pt.x - hit.x, y: pt.y - hit.y };
          playSfx("click");
        } else {
          toast("нажми на поставленный штамп или выключи «двигать»");
        }
        return;
      }

      var angle = randomTilt ? ((Math.random() - 0.5) * 0.55) : (manualDeg * Math.PI / 180);
      var created = { stamp: activeStamp, ink: activeInk, scale: activeScale, x: pt.x, y: pt.y, angle: angle, flip: activeFlip };
      placedStamps.push(created);
      if (e.pointerType === "mouse") {
        draggingStamp = created;
        dragOffset = { x: 0, y: 0 };
      }
      syncStencilUI();
      playSfx("stamp");
    });

    var releaseStampDrag = function (e) {
      if (!draggingStamp) return;
      draggingStamp = null;
      if (e && stCanvas.releasePointerCapture) { try { stCanvas.releasePointerCapture(e.pointerId); } catch (err) {} }
      syncStencilUI();
    };
    stCanvas.addEventListener("pointerup", releaseStampDrag);
    stCanvas.addEventListener("pointercancel", releaseStampDrag);

    stCanvas.addEventListener("wheel", function (e) {
      if (!canvasArmed && !e.shiftKey && !e.altKey) return;
      e.preventDefault();
      if (e.shiftKey) {
        activeScale = Math.max(0.35, Math.min(2.3, +(activeScale + (e.deltaY < 0 ? 0.12 : -0.12)).toFixed(2)));
        syncSizeButtons();
      } else {
        randomTilt = false;
        manualDeg = ((manualDeg + (e.deltaY < 0 ? 12 : -12)) + 360) % 360;
        if (manualDeg > 180) manualDeg -= 360;
        syncAngleReadout();
      }
      syncStencilUI();
    }, { passive: false });

    Array.prototype.slice.call(document.querySelectorAll("[data-stamp]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeStamp = btn.getAttribute("data-stamp");
        Array.prototype.slice.call(document.querySelectorAll("[data-stamp]")).forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        if (moveMode) {
          moveMode = false;
          if (stMoveBtn) {
            stMoveBtn.classList.remove("is-active");
            stMoveBtn.setAttribute("aria-pressed", "false");
          }
          stCanvas.classList.remove("is-move");
        }
        syncStencilUI();
        playSfx("click");
      });
    });

    var bgBtns = Array.prototype.slice.call(document.querySelectorAll("[data-bg]"));
    bgBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeBg = btn.getAttribute("data-bg") || "paper";
        bgBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        if (activeBg !== "paper") ensureBgImage(activeBg);
        syncStencilUI();
        playSfx("click");
      });
    });

    if (stUpload) {
      stUpload.addEventListener("change", function () {
        var file = stUpload.files && stUpload.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          var img = new Image();
          img.onload = function () {
            customBgImg = img;
            activeBg = "custom";
            bgBtns.forEach(function (b) { b.classList.remove("is-active"); });
            syncStencilUI();
            playSfx("open");
            toast("фото загружено локально в браузер — никуда не отправляется ★");
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
        stUpload.value = "";
      });
    }

    Array.prototype.slice.call(document.querySelectorAll("[data-ink]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeInk = btn.getAttribute("data-ink");
        Array.prototype.slice.call(document.querySelectorAll("[data-ink]")).forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        syncStencilUI();
        playSfx("click");
      });
    });

    Array.prototype.slice.call(document.querySelectorAll("[data-size]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeScale = parseFloat(btn.getAttribute("data-size")) || 1;
        syncSizeButtons();
        syncStencilUI();
        playSfx("click");
      });
    });

    if (stScaleDown) stScaleDown.addEventListener("click", function () {
      activeScale = Math.max(0.35, +(activeScale - 0.15).toFixed(2));
      syncSizeButtons();
      syncStencilUI();
      playSfx("click");
    });
    if (stScaleUp) stScaleUp.addEventListener("click", function () {
      activeScale = Math.min(2.3, +(activeScale + 0.15).toFixed(2));
      syncSizeButtons();
      syncStencilUI();
      playSfx("click");
    });

    function nudgeAngle(delta) {
      randomTilt = false;
      manualDeg = manualDeg + delta;
      if (manualDeg > 180) manualDeg -= 360;
      if (manualDeg < -180) manualDeg += 360;
      syncAngleReadout();
      syncStencilUI();
      playSfx("click");
    }
    if (stRotL) stRotL.addEventListener("click", function () { nudgeAngle(-15); });
    if (stRotR) stRotR.addEventListener("click", function () { nudgeAngle(15); });
    if (stFlipBtn) {
      stFlipBtn.addEventListener("click", function () {
        activeFlip = !activeFlip;
        stFlipBtn.classList.toggle("is-active", activeFlip);
        stFlipBtn.setAttribute("aria-pressed", activeFlip ? "true" : "false");
        syncStencilUI();
        playSfx("click");
      });
    }

    if (stTiltBtn) {
      stTiltBtn.addEventListener("click", function () {
        randomTilt = !randomTilt;
        syncAngleReadout();
        syncStencilUI();
        playSfx("click");
      });
    }

    if (stMoveBtn) {
      stMoveBtn.addEventListener("click", function () {
        moveMode = !moveMode;
        stMoveBtn.classList.toggle("is-active", moveMode);
        stMoveBtn.setAttribute("aria-pressed", moveMode ? "true" : "false");
        stCanvas.classList.toggle("is-move", moveMode);
        playSfx("click");
        toast(moveMode ? "режим сдвига: тяни любой штамп на листе ★" : "режим штамповки: кликай, чтобы добавлять");
      });
    }

    function undoStamp() {
      if (!placedStamps.length) return;
      placedStamps.pop();
      syncStencilUI();
      playSfx("click");
    }

    if (stUndo) stUndo.addEventListener("click", undoStamp);

    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key && e.key.toLowerCase() === "z") {
        if ((dialog && dialog.open) || (clubWin && clubWin.open)) return;
        if (!placedStamps.length) return;
        var rect = stCanvas.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          e.preventDefault();
          undoStamp();
          toast("последний штамп отменён");
        }
      }
    });

    if (stClear) stClear.addEventListener("click", function () {
      if (!placedStamps.length) return;
      placedStamps = [];
      syncStencilUI();
      playSfx("click");
      toast("штампы очищены ★");
    });

    if (stBook) stBook.addEventListener("click", function () {
      if (!placedStamps.length) {
        toast("сначала поставь хотя бы один штамп на лист ★");
        return;
      }
      var seen = {};
      var motifs = [];
      placedStamps.forEach(function (it) {
        var lbl = STAMP_LABELS[it.stamp] || it.stamp;
        if (!seen[lbl]) { seen[lbl] = true; motifs.push(lbl); }
      });
      var bgMeta = BG_BOOK_META[activeBg] || BG_BOOK_META.paper;
      if (bgMeta.pill) {
        bState.place = bgMeta.pill;
        selectBuilderPill("place", bgMeta.pill);
      }
      var prefix = activeBg === "paper" ? "идея с кальки: " : (bgMeta.label + ": ");
      jumpToBuilderWith(
        prefix + motifs.join(", "),
        "придумаем вместе",
        "примерочная перенесена в запись ★ (можно ещё скачать .png и прикрепить в чат)"
      );
    });

    if (stSave) stSave.addEventListener("click", function () {
      if (!placedStamps.length) {
        toast("сначала поставь хотя бы один штамп на лист ★");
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
        a.download = activeBg === "paper" ? "purrmeow-kalka.png" : "purrmeow-primerka.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        playSfx("win");
        toast("сохранено в " + a.download + " ★");
      } catch (err) {
        toast("экспорт доступен при запуске через сервер (npm run dev / сайт)");
      }
    });
  }

  /* ---------- подсветка активной главы в боковой рельсе ---------- */
  var railDots = Array.prototype.slice.call(document.querySelectorAll(".rail__dot[data-sec]"));
  var railTargets = railDots
    .map(function (a) { return { id: a.getAttribute("data-sec"), a: a, el: document.getElementById(a.getAttribute("data-sec")) }; })
    .filter(function (x) { return Boolean(x.el); });
  var currentSecId = "top";
  var onSectionChange = null;

  if (railTargets.length) {
    function updateRail() {
      var y = window.scrollY + window.innerHeight * 0.35;
      var active = railTargets[0];
      for (var i = 0; i < railTargets.length; i++) {
        var top = railTargets[i].el.getBoundingClientRect().top + window.scrollY;
        if (top <= y) active = railTargets[i];
      }
      railTargets.forEach(function (x) { x.a.classList.toggle("is-active", x === active); });
      if (active && active.id !== currentSecId) {
        currentSecId = active.id;
        if (typeof onSectionChange === "function") onSectionChange(currentSecId);
      }
    }
    window.addEventListener("scroll", updateRail, { passive: true });
    updateRail();
  }

  /* ---------- живой пиксельный котик (облачко мыслей + режим oneko) ---------- */
  var nekoBtn = document.getElementById("neko-pet");
  var nekoImg = document.getElementById("neko-img");
  var nekoBubble = document.getElementById("neko-bubble");

  if (nekoBtn && nekoImg) {
    var nekoX = 32;
    var nekoDir = 1;
    var nekoSitting = reduceMotion;
    var nekoFree = false;
    var freeX = 48;
    var freeY = 120;
    var targetX = 200;
    var targetY = 200;
    var idleSince = Date.now();
    var bubbleTimer = null;
    var lastAutoBubbleAt = 0;
    var seenSections = {};
    var lastTapAt = 0;

    var nekoMeows = [
      "мяу ♡ приходи на тату!",
      "двойной клик — побегу за курсором ★",
      "муррр ★ котик одобряет твой вкус",
      "пуррр ☾ загляни в свободные листы",
      "мяу ★ попробуй скин «1-bit» или «ЭЛТ»"
    ];
    var SECTION_LINES = {
      arkhiv: "кликни любой кадр — откроется лупа 1:1 ★",
      zazhivchik: "двигай шторку: смотри, как заживает контур!",
      eskizy: "свободные листы можно забрать в @sappyvamp ♡",
      kalka: "тут можно примерить эскиз на своё фото ✦",
      zapis: "не знаешь, что бить? крути рулетку ★",
      pamyatka: "не забудь выспаться и поесть до сеанса!"
    };
    var meowIdx = 0;

    function alignBubble(screenX, screenY) {
      if (!nekoBubble) return;
      nekoBubble.classList.remove("neko__bubble--left", "neko__bubble--right", "neko__bubble--below");
      if (screenX < 140) nekoBubble.classList.add("neko__bubble--left");
      else if (screenX > window.innerWidth - 150) nekoBubble.classList.add("neko__bubble--right");
      if (typeof screenY === "number" && screenY < 96) nekoBubble.classList.add("neko__bubble--below");
    }

    function nekoSay(text, ms) {
      if (!nekoBubble) { toast(text); return; }
      var rect = nekoBtn.getBoundingClientRect();
      alignBubble(rect.left + rect.width / 2, rect.top);
      nekoBubble.textContent = text;
      nekoBubble.hidden = false;
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(function () { nekoBubble.hidden = true; }, ms || 3200);
    }

    function syncNekoSprite() {
      var target = nekoSitting ? "images/stickers/neko-sit.gif" : "images/stickers/neko-walk.gif";
      if (nekoImg.getAttribute("src") !== target) nekoImg.setAttribute("src", target);
      nekoBtn.classList.toggle("is-left", nekoDir < 0);
    }
    syncNekoSprite();

    function setNekoFree(enable) {
      if (reduceMotion && enable) {
        nekoSay("мяу ♡ в режиме без анимации я просто посижу рядом", 3000);
        return;
      }
      if (enable === nekoFree) return;
      nekoFree = enable;
      nekoBtn.classList.remove("is-sleep");

      if (nekoFree) {
        var r = nekoBtn.getBoundingClientRect();
        freeX = Math.max(12, Math.min(window.innerWidth - 56, r.left || 32));
        freeY = Math.max(48, Math.min(window.innerHeight - 64, r.top || (window.innerHeight - 72)));
        targetX = freeX + 80;
        targetY = Math.max(80, freeY - 60);
        idleSince = Date.now();
        document.body.appendChild(nekoBtn);
        nekoBtn.classList.add("is-free");
        nekoBtn.style.left = Math.round(freeX) + "px";
        nekoBtn.style.top = Math.round(freeY) + "px";
        nekoSitting = false;
        syncNekoSprite();
        playSfx("win");
        nekoSay("свобода! бегаю за курсором (×2 клик — вернуть)", 3600);
      } else {
        nekoBtn.classList.remove("is-free");
        nekoBtn.style.top = "";
        nekoX = Math.max(16, Math.min(window.innerWidth - 150, Math.round(freeX)));
        nekoBtn.style.left = nekoX + "px";
        if (barWrap) barWrap.insertBefore(nekoBtn, barWrap.firstChild);
        nekoSitting = false;
        syncNekoSprite();
        playSfx("click");
        nekoSay("вернулся на пост ★", 2400);
      }
    }

    onSectionChange = function (secId) {
      if (reduceMotion || nekoFree) return;
      if (!barWrap || !barWrap.classList.contains("is-shown")) return;
      if (seenSections[secId] || !SECTION_LINES[secId]) return;
      var now = Date.now();
      if (now - lastAutoBubbleAt < 5500) return;
      seenSections[secId] = true;
      lastAutoBubbleAt = now;
      nekoSay(SECTION_LINES[secId], 3600);
    };

    document.addEventListener("mousemove", function (e) {
      if (!nekoFree) return;
      targetX = e.clientX;
      targetY = e.clientY;
    }, { passive: true });

    document.addEventListener("pointerdown", function (e) {
      if (!nekoFree || e.pointerType === "mouse") return;
      if (e.target.closest("#neko-pet, button, a, input, canvas")) return;
      targetX = e.clientX;
      targetY = e.clientY;
    }, { passive: true });

    document.addEventListener("keydown", function (e) {
      if (nekoFree && e.key === "Escape") setNekoFree(false);
    });
    window.addEventListener("resize", function () {
      if (!nekoFree) return;
      freeX = Math.max(8, Math.min(window.innerWidth - 52, freeX));
      freeY = Math.max(44, Math.min(window.innerHeight - 54, freeY));
      nekoBtn.style.left = Math.round(freeX) + "px";
      nekoBtn.style.top = Math.round(freeY) + "px";
    });

    if (!reduceMotion) {
      var sitCounter = 0;
      setInterval(function () {
        if (nekoFree) {
          var dx = targetX - (freeX + 22);
          var dy = targetY - (freeY + 18);
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 34) {
            var step = Math.min(13, dist - 24);
            freeX = Math.max(8, Math.min(window.innerWidth - 52, freeX + (dx / dist) * step));
            freeY = Math.max(44, Math.min(window.innerHeight - 54, freeY + (dy / dist) * step));
            if (Math.abs(dx) > 3) nekoDir = dx >= 0 ? 1 : -1;
            nekoSitting = false;
            nekoBtn.classList.remove("is-sleep");
            idleSince = Date.now();
            nekoBtn.style.left = Math.round(freeX) + "px";
            nekoBtn.style.top = Math.round(freeY) + "px";
            syncNekoSprite();
          } else {
            if (!nekoSitting) {
              nekoSitting = true;
              idleSince = Date.now();
              syncNekoSprite();
            } else if (Date.now() - idleSince > 3200) {
              nekoBtn.classList.add("is-sleep");
            }
          }
          return;
        }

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
      }, 95);
    }

    nekoBtn.addEventListener("click", function () {
      var now = Date.now();
      if (now - lastTapAt < 340) {
        lastTapAt = 0;
        setNekoFree(!nekoFree);
        return;
      }
      lastTapAt = now;
      nekoSitting = true;
      nekoBtn.classList.remove("is-sleep");
      idleSince = now;
      syncNekoSprite();
      nekoBtn.classList.add("is-hop");
      setTimeout(function () { nekoBtn.classList.remove("is-hop"); }, 220);
      playSfx("meow");
      nekoSay(nekoMeows[meowIdx++ % nekoMeows.length], 3200);
    });
  }
})();
