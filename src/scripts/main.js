/* ==========================================================================
   purrmeow tattoos — финальный интерактив в духе авторских сайтов нулевых (v20).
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

  /* ---------- шина книги секретов (подключается ниже) ---------- */
  var onSecretHit = function () {};
  function hitSecret(id) { onSecretHit(id); }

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
  function setSfxState(on, announce) {
    sfxOn = Boolean(on);
    if (sfxBtn) {
      sfxBtn.classList.toggle("is-active", sfxOn);
      sfxBtn.setAttribute("aria-pressed", sfxOn ? "true" : "false");
      sfxBtn.textContent = sfxOn ? "♪ ON" : "♪ SFX";
    }
    if (announce) {
      if (sfxOn) {
        playSfx("open");
        toast("8-бит клики и звук машинки включены ♪");
      } else {
        toast("звуки интерфейса выключены");
      }
    }
  }
  if (sfxBtn) {
    sfxBtn.addEventListener("click", function () {
      setSfxState(!sfxOn, true);
    });
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-buzz="1"]')).forEach(function (el) {
    if (finePointer) {
      el.addEventListener("mouseenter", function () { playSfx("buzz"); });
    }
    el.addEventListener("pointerdown", function () { playSfx("buzz"); });
  });

  /* ---------- 4 скина + динамическая пиксельная фавиконка во вкладке ---------- */
  var THEME_COLORS = { green: "#189a18", night: "#0c0c10", zine: "#f1eee5", bit1: "#ff007f", vamp: "#0b0508" };
  var SKIN_LABELS = {
    green: "родной зелёный ★",
    night: "ночная готика ☾",
    zine: "ксерокс-зин",
    bit1: "1-bit панк-растр ★",
    vamp: "секретный вампирик ☾"
  };
  var skinBtns = Array.prototype.slice.call(document.querySelectorAll("[data-skin-set]"));
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var favLink = document.getElementById("favicon-svg");

  function updateFavicon(skin) {
    if (!favLink) return;
    var bg = THEME_COLORS[skin] || "#189a18";
    var eye = skin === "vamp" ? "#ff1e4d" : (skin === "bit1" ? "#ff007f" : "#fff54f");
    var pink = skin === "vamp" ? "#ff9eb5" : (skin === "bit1" ? "#ff007f" : "#ff8fc8");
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
    var clean = (skin === "night" || skin === "zine" || skin === "bit1" || skin === "vamp") ? skin : "green";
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
  var SECRET_TRACK = {
    name: "04. vampiric_club.xm",
    tempo: 185,
    wave: "sawtooth",
    lead: [440, 523.25, 659.25, 698.46, 659.25, 523.25, 415.30, 493.88,
           587.33, 659.25, 587.33, 493.88, 440, 392, 415.30, 440],
    bass: [110, 0, 110, 110, 103.83, 0, 103.83, 0, 98, 0, 98, 0, 82.41, 0, 103.83, 0]
  };
  var secretTrackAdded = false;
  function unlockSecretTrack() {
    if (secretTrackAdded) return;
    secretTrackAdded = true;
    TRACKS.push(SECRET_TRACK);
  }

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
    if (!sfxOn) setSfxState(true, false);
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
      if (compareTouched && clamped <= 14) hitSecret("healed");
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
      if (Number(compareRange.value) <= 14) hitSecret("healed");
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
      if (metkaPost) { var sp = shown.getAttribute("data-post"); metkaPost.textContent = sp ? ("пост " + sp) : (shown.getAttribute("data-caption") || "архив"); }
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

  var scrollHooks = [];
  var scrollPending = false;
  function runScrollFrame() {
    scrollPending = false;
    if (shots.length) tick();
    for (var i = 0; i < scrollHooks.length; i++) scrollHooks[i]();
  }
  function onScrollFrame() {
    if (scrollPending) return;
    scrollPending = true;
    window.requestAnimationFrame(runScrollFrame);
  }
  window.addEventListener("scroll", onScrollFrame, { passive: true });
  window.addEventListener("resize", onScrollFrame);
  if (shots.length) tick();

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

  var allFigures = workFigures.concat(sheetFigures);
  var lbFavBtn = document.getElementById("lightbox-fav");
  var lbRandBtn = document.getElementById("lightbox-random");
  var lbTagsEl = document.getElementById("lightbox-tags");
  var lbTagResetBtn = document.getElementById("lightbox-tag-reset");
  var activeTagBranch = "";
  var baseReturnList = null;

  var MOOD_KEY = "purrmeow-moodboard";
  var moodIds = [];
  try {
    var rawMood = JSON.parse(localStorage.getItem(MOOD_KEY) || "[]");
    if (Array.isArray(rawMood)) moodIds = rawMood.filter(Boolean);
  } catch (e) { moodIds = []; }

  function figureData(fig) {
    var img = fig.querySelector("img");
    var rawTags = fig.getAttribute("data-tags") || "";
    return {
      id: fig.getAttribute("data-id") || "",
      zone: fig.getAttribute("data-zone") || "",
      tags: rawTags ? rawTags.split(",").filter(Boolean) : [],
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

  function isInMoodboard(id) { return Boolean(id) && moodIds.indexOf(id) !== -1; }

  function syncMoodboardBadges() {
    allFigures.forEach(function (fig) {
      fig.classList.toggle("is-fav", isInMoodboard(fig.getAttribute("data-id")));
    });
    var cnt = moodIds.length;
    var mbCount = document.getElementById("moodboard-count");
    var mbBtn = document.getElementById("moodboard-btn");
    var bMoodBtn = document.getElementById("builder-mood");
    var bMoodN = document.getElementById("builder-mood-n");
    if (mbCount) mbCount.textContent = String(cnt);
    if (mbBtn) mbBtn.classList.toggle("has-items", cnt > 0);
    if (bMoodN) bMoodN.textContent = String(cnt);
    if (bMoodBtn) bMoodBtn.hidden = cnt === 0;
    if (lbFavBtn && currentData) {
      var saved = isInMoodboard(currentData.id);
      lbFavBtn.setAttribute("aria-pressed", saved ? "true" : "false");
      lbFavBtn.textContent = saved ? "♥ в мудборде" : "♡ в мудборд";
    }
  }

  function saveMoodboard() {
    try { localStorage.setItem(MOOD_KEY, JSON.stringify(moodIds)); } catch (e) {}
    syncMoodboardBadges();
  }

  function toggleMoodId(id, label) {
    if (!id) return;
    var idx = moodIds.indexOf(id);
    if (idx === -1) {
      moodIds.push(id);
      saveMoodboard();
      playSfx("win");
      toast("добавлено в мудборд ♡ " + (label || ""));
      hitSecret("moodboard");
    } else {
      moodIds.splice(idx, 1);
      saveMoodboard();
      playSfx("click");
      toast("убрано из мудборда");
    }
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
    if (lbTitle) {
      lbTitle.textContent = activeTagBranch
        ? ("★ ветка #" + activeTagBranch)
        : (currentData.isSheet ? "★ просмотр эскиза" : "★ просмотр кадра");
    }
    if (lbBook) lbBook.textContent = currentData.isSheet ? "хочу этот лист → записаться" : "хочу похожее → записаться";
    if (lbLink) {
      lbLink.textContent = currentData.post ? "открыть пост в Telegram ↗" : "канал в Telegram ↗";
    }
    if (lbMeta) {
      lbMeta.textContent = [currentData.state, currentData.date, currentData.post ? ("пост #" + currentData.post) : "личный архив мастера"].filter(Boolean).join(" · ");
    }
    if (lbTagsEl) {
      lbTagsEl.textContent = "";
      currentData.tags.forEach(function (tag) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lightbox__tag" + (tag === activeTagBranch ? " is-active" : "");
        btn.textContent = "#" + tag;
        btn.addEventListener("click", function () { jumpLightboxByTag(tag); });
        lbTagsEl.appendChild(btn);
      });
    }
    if (lbTagResetBtn) lbTagResetBtn.hidden = !activeTagBranch;
    syncMoodboardBadges();
  }

  function jumpLightboxByTag(tag) {
    var matching = allFigures.filter(function (fig) {
      var list = (fig.getAttribute("data-tags") || "").split(",");
      return list.indexOf(tag) !== -1;
    });
    if (!matching.length) return;
    if (!activeTagBranch) baseReturnList = activeList.slice();
    activeTagBranch = tag;
    var curFig = activeList[current];
    activeList = matching;
    var curIdx = matching.indexOf(curFig);
    var nextIdx = matching.length > 1 ? ((curIdx + 1) % matching.length) : 0;
    playSfx("open");
    show(nextIdx);
    toast("ветка #" + tag + ": " + matching.length + " шт. ✦");
    hitSecret("moodboard");
  }

  function openLightbox(fig, list) {
    activeTagBranch = "";
    baseReturnList = null;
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

    if (lbFavBtn) {
      lbFavBtn.addEventListener("click", function () {
        if (currentData) toggleMoodId(currentData.id, currentData.caption);
      });
    }
    if (lbRandBtn) {
      lbRandBtn.addEventListener("click", function () {
        if (!allFigures.length) return;
        activeTagBranch = "";
        activeList = allFigures.slice();
        var nextIdx = Math.floor(Math.random() * activeList.length);
        if (activeList.length > 1 && activeList[nextIdx] && currentData && activeList[nextIdx].getAttribute("data-id") === currentData.id) {
          nextIdx = (nextIdx + 1) % activeList.length;
        }
        playSfx("open");
        show(nextIdx);
        toast("телепорт ★ случайный кадр из архива");
      });
    }
    if (lbTagResetBtn) {
      lbTagResetBtn.addEventListener("click", function () {
        var curFig = activeList[current];
        activeTagBranch = "";
        activeList = baseReturnList || visibleWorks();
        baseReturnList = null;
        var idx = activeList.indexOf(curFig);
        playSfx("click");
        show(idx === -1 ? 0 : idx);
      });
    }
    var lbCopyLinkBtn = document.getElementById("lightbox-copy-link");
    if (lbCopyLinkBtn) {
      lbCopyLinkBtn.addEventListener("click", function () {
        if (!currentData || !currentData.id) return;
        var shareUrl = window.location.origin + window.location.pathname + "?work=" + encodeURIComponent(currentData.id);
        playSfx("click");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrl).then(
            function () { toast("ссылка на «" + currentData.caption + "» скопирована ★"); },
            function () { toast("ссылка: ?work=" + currentData.id); }
          );
        } else {
          toast("ссылка: ?work=" + currentData.id);
        }
      });
    }
    if (lbBook) {
      lbBook.addEventListener("click", function () {
        var d = currentData;
        closeLightbox();
        if (!d) return;
        var extra = d.post
          ? ((d.isSheet ? "лист из поста #" : "референс из поста #") + d.post + " «" + d.caption + "»")
          : ("референс «" + d.caption + "»");
        var ideaMode = d.isSheet ? "лист из канала" : "придумаем вместе";
        jumpToBuilderWith(extra, ideaMode, (d.post ? ("пост #" + d.post) : ("работа «" + d.caption + "»")) + " добавлена в сообщение для @sappyvamp ★");
      });
    }

    document.addEventListener("keydown", function (event) {
      if (!dialog.open) return;
      if (event.key === "ArrowLeft") { event.preventDefault(); show(current - 1); }
      else if (event.key === "ArrowRight") { event.preventDefault(); show(current + 1); }
      else if (event.key && event.key.toLowerCase() === "z") {
        event.preventDefault();
        setZoom(!dialog.classList.contains("is-zoomed"));
      } else if (event.key && event.key.toLowerCase() === "f") {
        event.preventDefault();
        if (currentData) toggleMoodId(currentData.id, currentData.caption);
      } else if (event.key && event.key.toLowerCase() === "r") {
        event.preventDefault();
        if (lbRandBtn) lbRandBtn.click();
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

  try {
    var reqWorkId = new URLSearchParams(window.location.search).get("work");
    if (reqWorkId) {
      var targetFig = allFigures.find(function (f) { return f.getAttribute("data-id") === reqWorkId; });
      if (targetFig) {
        var targetList = targetFig.getAttribute("data-sheet") === "1" ? sheetFigures : workFigures;
        setTimeout(function () { openLightbox(targetFig, targetList); }, 180);
      }
    }
  } catch (e) {}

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
            hitSecret("sticker");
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
  function tapSparkBurst(x, y, count) {
    if (reduceMotion) return;
    var n = count || 6;
    var colors = ["#fff54f", "#ff8fc8", "#ffffff"];
    var svgNS = "http://www.w3.org/2000/svg";
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.4;
      var dist = 22 + Math.random() * 28;
      var svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 12 12");
      svg.setAttribute("class", "tap-spark");
      svg.style.left = Math.round(x) + "px";
      svg.style.top = Math.round(y) + "px";
      svg.style.setProperty("--tx", Math.round(Math.cos(ang) * dist) + "px");
      svg.style.setProperty("--ty", Math.round(Math.sin(ang) * dist) + "px");
      var path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", "M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z");
      path.setAttribute("fill", colors[i % colors.length]);
      path.setAttribute("stroke", "#000");
      path.setAttribute("stroke-width", "1.1");
      svg.appendChild(path);
      document.body.appendChild(svg);
      (function (node) {
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 540);
      })(svg);
    }
  }

  document.addEventListener("pointerdown", function (e) {
    if (reduceMotion) return;
    var hit = e.target && e.target.closest && e.target.closest(".sticker, .inkcut, #stencil-mix, #roulette-spin, .hero__cta, .btn, .bmap__pin, .bmap__zone-shape, #contra-check, #neko-pet");
    if (!hit) return;
    if (e.pointerType !== "mouse" || hit.id === "stencil-mix" || hit.id === "roulette-spin") {
      tapSparkBurst(e.clientX, e.clientY, 6);
    }
  }, { passive: true });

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
      clubWin._lastFocus = document.activeElement;
      clubWin.showModal();
      document.body.classList.add("no-scroll");
      if (clubClose) clubClose.focus();
    }
    hitSecret("club");
  }

  if (clubWin) {
    clubWin.addEventListener("close", function () {
      document.body.classList.remove("no-scroll");
      if (clubWin._lastFocus && typeof clubWin._lastFocus.focus === "function") clubWin._lastFocus.focus();
      clubWin._lastFocus = null;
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
    if ((dialog && dialog.open) || (clubWin && clubWin.open) || (moodWin && moodWin.open) || (secretsWin && secretsWin.open) || (ticketWin && ticketWin.open) || (welcomeWin && welcomeWin.open)) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    var activeTag = document.activeElement && document.activeElement.tagName;
    if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;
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
  var reelImgEl = document.getElementById("reel-img");
  var rouletteArtEl = document.getElementById("roulette-art");
  var rouletteNoteEl = document.getElementById("roulette-note");

  var R_MOTIFS = [
    "зубки", "терновое сердце", "кибер-котик", "мотылёк и цветы",
    "ножницы с бантом", "звёзды и котик", "зайка", "страшилка",
    "бабочка", "колючая ветка", "солнце и луна", "кинжал в шипах",
    "череп с крыльями", "паутинка и звёзды", "лотос с сердечком",
    "летучая мышь", "готический глаз", "котик на луне", "паук и лилия", "вишенки в шипах", "серафим"
  ];
  var MOTIF_PIXELS = {
    "зубки": "images/roulette/teeth.webp",
    "терновое сердце": "images/roulette/thorn-heart.webp",
    "кибер-котик": "images/roulette/cyber-cat.webp",
    "мотылёк и цветы": "images/roulette/moth-roses.webp",
    "ножницы с бантом": "images/roulette/scissors.webp",
    "звёзды и котик": "images/roulette/stars-cat.webp",
    "зайка": "images/roulette/bunny.webp",
    "страшилка": "images/roulette/horror.webp",
    "бабочка": "images/roulette/butterfly.webp",
    "колючая ветка": "images/roulette/thorn-branch.webp",
    "солнце и луна": "images/roulette/sun-moon.webp",
    "кинжал в шипах": "images/roulette/dagger.webp",
    "череп с крыльями": "images/roulette/skull-wings.webp",
    "паутинка и звёзды": "images/roulette/spiderweb.webp",
    "лотос с сердечком": "images/roulette/lotus.webp",
    "летучая мышь": "images/roulette/bat.webp",
    "готический глаз": "images/roulette/goth-eye.webp",
    "котик на луне": "images/roulette/moon-cat.webp",
    "паук и лилия": "images/roulette/spider-lily.webp",
    "вишенки в шипах": "images/roulette/cherries.webp",
    "серафим": "images/roulette/seraphim.webp"
  };

  function syncReelArt(motif, pop) {
    if (!reelImgEl) return;
    var src = MOTIF_PIXELS[motif] || "images/roulette/cyber-cat.webp";
    if (reelImgEl.getAttribute("src") !== src) reelImgEl.setAttribute("src", src);
    reelImgEl.setAttribute("alt", "пиксельный эскиз: " + motif);
    if (pop && rouletteArtEl) {
      rouletteArtEl.classList.add("is-pop");
      setTimeout(function () { rouletteArtEl.classList.remove("is-pop"); }, 220);
    }
  }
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
        syncReelArt(m, step === totalSteps - 1);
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
          hitSecret("roulette");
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
  var CARE_STAGES = {
    d1: {
      title: "Свежая тату: лёгкая краснота, тепло и сукровица — это норма",
      text: "Спокойно носи плёнку по схеме мастера или аккуратно промывай тёплой водой с мягким мылом, промакивай бумажным полотенцем и наноси тонкий слой крема."
    },
    d4: {
      title: "Начало шелушения: татуировка может стать матовой и слегка зудеть",
      text: "Не чеши и не сдирай чешуйки — просто мягко увлажняй тонким слоем крема, чтобы кожа не пересыхала и контур остался ровным."
    },
    d8: {
      title: "Финишное заживление: шелушение почти прошло, кожа обновляется",
      text: "Линии могут временно казаться чуть приглушёнными под тонкой новой кожей. Всё ещё держи паузу от бани, сауны, бассейна и загара."
    },
    d30: {
      title: "Полное заживление: кожа спокойная, пигмент окончательно уселся ♡",
      text: "Можно возвращаться к обычному режиму, летом защищай тату кремом с SPF — и заглядывай на фото «заживчика»!"
    }
  };
  var careStageBtns = Array.prototype.slice.call(document.querySelectorAll("[data-care-stage]"));
  var careStageTitle = document.getElementById("care-stage-title");
  var careStageText = document.getElementById("care-stage-text");
  if (careStageBtns.length) {
    careStageBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-care-stage");
        var st = CARE_STAGES[key];
        if (!st) return;
        careStageBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        if (careStageTitle) careStageTitle.textContent = st.title;
        if (careStageText) careStageText.textContent = st.text;
        playSfx("click");
      });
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

  /* ---------- конструктор пиксель-эскизов и примерочная (#kalka v13) ---------- */
  var stCanvas = document.getElementById("stencil-canvas");
  var stCtx = stCanvas ? stCanvas.getContext("2d") : null;
  var stHint = document.getElementById("stencil-hint");
  var stStat = document.getElementById("stencil-stat");
  var stUndo = document.getElementById("stencil-undo");
  var stClear = document.getElementById("stencil-clear");
  var stSave = document.getElementById("stencil-save");
  var stSaveAlpha = document.getElementById("stencil-save-alpha");
  var stBook = document.getElementById("stencil-to-booking");
  var stTiltBtn = document.getElementById("stencil-tilt");
  var stMoveBtn = document.getElementById("stencil-move");
  var stSymBtn = document.getElementById("stencil-sym");
  var stMixBtn = document.getElementById("stencil-mix");
  var stUpload = document.getElementById("stencil-upload");
  var stRotL = document.getElementById("stencil-rot-l");
  var stRotR = document.getElementById("stencil-rot-r");
  var stAngEl = document.getElementById("stencil-ang");
  var stScaleDown = document.getElementById("stencil-scale-down");
  var stScaleUp = document.getElementById("stencil-scale-up");
  var stFlipBtn = document.getElementById("stencil-flip");
  var stLayerDown = document.getElementById("stencil-layer-down");
  var stLayerUp = document.getElementById("stencil-layer-up");
  var stLayerDup = document.getElementById("stencil-layer-dup");
  var stLayerDel = document.getElementById("stencil-layer-del");
  var stAlpha = document.getElementById("stencil-alpha");
  var stAlphaVal = document.getElementById("stencil-alpha-val");
  var stSelLabel = document.getElementById("stencil-sel-label");
  var stTextInput = document.getElementById("stencil-text-input");
  var stTextFontBtn = document.getElementById("stencil-text-font");
  var stTextAddBtn = document.getElementById("stencil-text-add");

  if (stCanvas && stCtx) {
    var STAMP_SOURCES = {
      /* тушь / база */
      eye: "images/cut/eye-ink.webp",
      heart: "images/cut/heart-spikes-ink.webp",
      dagger: "images/cut/dagger-ink.webp",
      mooncat: "images/stickers/moon-cat.gif",
      butterfly: "images/stickers/skull-butterfly.gif",
      bunny: "images/stickers/bunny-sketches.gif",
      vampcat: "images/stickers/cat-saratov.gif",
      wireheart: "images/stickers/heart-nezh.gif",
      /* 17 пиксельных модулей */
      "mod-bat-wings": "images/kalka/bat-wings.webp",
      "mod-angel-wings": "images/kalka/angel-wings.webp",
      "mod-thorn-wreath": "images/kalka/thorn-wreath.webp",
      "mod-cybersigil": "images/kalka/cybersigil.webp",
      "mod-goth-cross": "images/kalka/goth-cross.webp",
      "mod-moon-charms": "images/kalka/moon-charms.webp",
      "mod-horns": "images/kalka/horns.webp",
      "mod-halo": "images/kalka/halo.webp",
      "mod-crown": "images/kalka/crown.webp",
      "mod-bow": "images/kalka/bow.webp",
      "mod-spider": "images/kalka/spider.webp",
      "mod-bandaid": "images/kalka/bandaid.webp",
      "mod-barbed-wire": "images/kalka/barbed-wire.webp",
      "mod-chain-lock": "images/kalka/chain-lock.webp",
      "mod-rose": "images/kalka/rose.webp",
      "mod-teardrops": "images/kalka/teardrops.webp",
      "mod-ribbon": "images/kalka/ribbon.webp",
      /* 20 пиксельных эскизов */
      "sk-teeth": "images/roulette/teeth.webp",
      "sk-thorn-heart": "images/roulette/thorn-heart.webp",
      "sk-cyber-cat": "images/roulette/cyber-cat.webp",
      "sk-moth-roses": "images/roulette/moth-roses.webp",
      "sk-scissors": "images/roulette/scissors.webp",
      "sk-stars-cat": "images/roulette/stars-cat.webp",
      "sk-bunny": "images/roulette/bunny.webp",
      "sk-horror": "images/roulette/horror.webp",
      "sk-butterfly": "images/roulette/butterfly.webp",
      "sk-thorn-branch": "images/roulette/thorn-branch.webp",
      "sk-sun-moon": "images/roulette/sun-moon.webp",
      "sk-dagger": "images/roulette/dagger.webp",
      "sk-skull-wings": "images/roulette/skull-wings.webp",
      "sk-spiderweb": "images/roulette/spiderweb.webp",
      "sk-lotus": "images/roulette/lotus.webp",
      "sk-bat": "images/roulette/bat.webp",
      "sk-goth-eye": "images/roulette/goth-eye.webp",
      "sk-moon-cat": "images/roulette/moon-cat.webp",
      "sk-spider-lily": "images/roulette/spider-lily.webp",
      "sk-cherries": "images/roulette/cherries.webp",
      "sk-seraphim": "images/roulette/seraphim.webp"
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
      belly: { label: "примерка на животе", pill: "живот" },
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

    function ensureStampImage(key) {
      if (!STAMP_SOURCES[key]) return null;
      if (rawImages[key]) return rawImages[key];
      var img = new Image();
      img.decoding = "async";
      img.onload = function () { syncStencilUI(); };
      img.src = STAMP_SOURCES[key];
      rawImages[key] = img;
      return img;
    }

    function ensureBgImage(key) {
      if (!BG_SOURCES[key] || bgImages[key]) return;
      var img = new Image();
      img.decoding = "async";
      img.onload = function () { syncStencilUI(); };
      img.src = BG_SOURCES[key];
      bgImages[key] = img;
    }

    var activeStamp = "mod-bat-wings";
    var activeInk = "color";
    var activeBg = "paper";
    var activeScale = 1;
    var activeOpacity = 1;
    var randomTilt = false;
    var manualDeg = 0;
    var moveMode = false;
    var symMode = false;
    var activeFlip = false;
    var textFontMode = "thorn";
    var KALKA_SESSION_KEY = "purrmeow-kalka-stamps";
    var placedStamps = [];
    var selectedStamp = null;
    var hoverPos = null;
    var draggingStamp = null;
    var dragOffset = { x: 0, y: 0 };
    var canvasArmed = false;
    var pairSeq = 1;

    try {
      var savedKalka = JSON.parse(sessionStorage.getItem(KALKA_SESSION_KEY) || "[]");
      if (Array.isArray(savedKalka) && savedKalka.length) {
        placedStamps = savedKalka.filter(function (it) { return it && typeof it === "object"; });
        placedStamps.forEach(function (it) {
          if (it.stamp) ensureStampImage(it.stamp);
          if (it.pairId && it.pairId >= pairSeq) pairSeq = it.pairId + 1;
        });
      }
    } catch (e) {}

    ensureStampImage(activeStamp);

    /* категории элементов (модули / эскизы / тушь) */
    var catTabs = Array.prototype.slice.call(document.querySelectorAll("[data-st-cat]"));
    var catPanels = Array.prototype.slice.call(document.querySelectorAll("[data-st-panel]"));
    catTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var cat = tab.getAttribute("data-st-cat");
        catTabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
        });
        catPanels.forEach(function (p) {
          p.hidden = p.getAttribute("data-st-panel") !== cat;
        });
        playSfx("click");
      });
    });

    function stampBaseHeight(key) {
      if (key === "dagger") return 164;
      if (key === "mod-bat-wings" || key === "mod-angel-wings" || key === "mod-thorn-wreath" || key === "mod-cybersigil" || key === "mod-goth-cross" || key === "mod-moon-charms") return 210;
      if (key.indexOf("mod-") === 0) return 128;
      if (key.indexOf("sk-") === 0) return 152;
      return 118;
    }

    function isSmoothArt(key) {
      return key === "eye" || key === "heart" || key === "dagger";
    }

    function getPairPartner(item) {
      if (!item || !item.pairId) return null;
      for (var i = 0; i < placedStamps.length; i++) {
        if (placedStamps[i] !== item && placedStamps[i].pairId === item.pairId) return placedStamps[i];
      }
      return null;
    }

    function syncAngleReadout() {
      var deg = selectedStamp ? Math.round(selectedStamp.angle * 180 / Math.PI) : manualDeg;
      if (stAngEl) stAngEl.textContent = (!selectedStamp && randomTilt) ? "авто" : (deg + "°");
      if (stTiltBtn) {
        stTiltBtn.classList.toggle("is-active", randomTilt);
        stTiltBtn.setAttribute("aria-pressed", randomTilt ? "true" : "false");
        stTiltBtn.textContent = randomTilt ? "криво" : "ровно";
      }
    }

    function syncSizeButtons() {
      var curScale = selectedStamp ? selectedStamp.scale : activeScale;
      Array.prototype.slice.call(document.querySelectorAll("[data-size]")).forEach(function (b) {
        var v = parseFloat(b.getAttribute("data-size"));
        b.classList.toggle("is-active", Math.abs(v - curScale) < 0.08);
      });
    }

    function syncSelectedInspector() {
      if (selectedStamp && placedStamps.indexOf(selectedStamp) === -1) selectedStamp = null;
      var hasSel = Boolean(selectedStamp);
      if (stSelLabel) {
        if (hasSel) {
          var lbl = selectedStamp.type === "text"
            ? ("«" + selectedStamp.text + "»")
            : (STAMP_LABELS[selectedStamp.stamp] || selectedStamp.stamp);
          stSelLabel.textContent = "слой: " + lbl;
        } else {
          stSelLabel.textContent = "слой:";
        }
      }
      if (stLayerDown) stLayerDown.disabled = !hasSel;
      if (stLayerUp) stLayerUp.disabled = !hasSel;
      if (stLayerDup) stLayerDup.disabled = !hasSel;
      if (stLayerDel) stLayerDel.disabled = !hasSel;
      var curOp = hasSel && typeof selectedStamp.opacity === "number" ? selectedStamp.opacity : activeOpacity;
      var pct = Math.round(curOp * 100);
      if (stAlpha) stAlpha.value = String(pct);
      if (stAlphaVal) stAlphaVal.textContent = pct + "%";
      if (stFlipBtn) {
        var fl = hasSel ? Boolean(selectedStamp.flip) : activeFlip;
        stFlipBtn.classList.toggle("is-active", fl);
        stFlipBtn.setAttribute("aria-pressed", fl ? "true" : "false");
      }
      syncAngleReadout();
      syncSizeButtons();
    }

    function getTintedCanvas(key, inkMode) {
      var img = ensureStampImage(key);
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
        var isInkCut = isSmoothArt(key);

        for (var i = 0; i < d.length; i += 4) {
          var a = d[i + 3];
          if (a < 16) { d[i + 3] = 0; continue; }
          if (!isInkCut) {
            var lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            var darkness = Math.max(0.18, Math.min(1, (242 - lum) / 185));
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
      if (item.stamp === "fangs") {
        var s = item.scale;
        ctx.save();
        ctx.lineWidth = 3 * s;
        ctx.strokeStyle = item.ink === "purple" ? "#4b1d96" : "#000000";
        ctx.fillStyle = item.ink === "color" ? "#fff7f4" : fill;
        ctx.beginPath();
        ctx.moveTo(-42 * s, -12 * s);
        ctx.quadraticCurveTo(0, -24 * s, 42 * s, -12 * s);
        ctx.lineTo(34 * s, 4 * s);
        ctx.lineTo(24 * s, 32 * s);
        ctx.lineTo(14 * s, 2 * s);
        ctx.lineTo(5 * s, 8 * s);
        ctx.lineTo(0, 2 * s);
        ctx.lineTo(-5 * s, 8 * s);
        ctx.lineTo(-14 * s, 2 * s);
        ctx.lineTo(-24 * s, 32 * s);
        ctx.lineTo(-34 * s, 4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (item.ink === "color") {
          ctx.fillStyle = "#ff1e4d";
          ctx.beginPath();
          ctx.arc(24 * s, 40 * s, 4.5 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        return;
      }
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

    function drawTextStamp(ctx, item) {
      var isThorn = item.font !== "pixel";
      var sz = Math.round((isThorn ? 46 : 28) * item.scale);
      ctx.font = (isThorn ? '400 ' : '700 ') + sz + 'px ' + (isThorn ? '"PurrThorn", Impact, sans-serif' : '"PurrPixel", monospace');
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      var txt = isThorn ? item.text.toUpperCase() : item.text;
      if (item.ink === "purple") {
        ctx.fillStyle = "#4b1d96";
        ctx.fillText(txt, 0, 0);
      } else if (item.ink === "black") {
        ctx.fillStyle = "#0e0e12";
        ctx.fillText(txt, 0, 0);
      } else {
        ctx.lineWidth = Math.max(4, Math.round(sz * 0.16));
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#000000";
        ctx.strokeText(txt, 0, 0);
        ctx.fillStyle = "#fff54f";
        ctx.fillText(txt, 0, 0);
      }
    }

    function drawStampItem(ctx, item, isGhost, hideUi) {
      var onPhoto = activeBg !== "paper";
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.angle);
      if (item.flip) ctx.scale(-1, 1);

      if (onPhoto && item.ink !== "color" && !isGhost && !hideUi) {
        ctx.globalCompositeOperation = "multiply";
      } else if (onPhoto && item.ink !== "color" && hideUi === "with-bg") {
        ctx.globalCompositeOperation = "multiply";
      }

      var itemOp = typeof item.opacity === "number" ? item.opacity : 1;
      if (isGhost) {
        ctx.globalAlpha = 0.44 * itemOp;
      } else if (onPhoto && hideUi !== "alpha") {
        ctx.globalAlpha = (item.ink === "purple" ? 0.84 : (item.ink === "black" ? 0.88 : 0.96)) * itemOp;
      } else {
        ctx.globalAlpha = (item.ink === "purple" ? 0.92 : 1) * itemOp;
      }

      var boxW = 36 * item.scale;
      var boxH = 36 * item.scale;

      if (item.type === "text") {
        drawTextStamp(ctx, item);
        boxW = Math.max(44, item.text.length * 13 * item.scale);
        boxH = 26 * item.scale;
      } else if (item.stamp === "star" || item.stamp === "spark" || item.stamp === "fangs") {
        drawVectorStamp(ctx, item);
      } else {
        var src = getTintedCanvas(item.stamp, item.ink);
        if (src) {
          var dh = stampBaseHeight(item.stamp) * item.scale;
          var dw = dh * (src.width / src.height);
          ctx.imageSmoothingEnabled = isSmoothArt(item.stamp);
          ctx.drawImage(src, -dw / 2, -dh / 2, dw, dh);
          boxW = dw / 2;
          boxH = dh / 2;
        }
      }

      if (!hideUi && (isGhost || item === selectedStamp || item === draggingStamp)) {
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = isGhost ? 0.6 : 0.92;
        ctx.strokeStyle = (onPhoto && !isGhost) ? "#fff54f" : (item === selectedStamp ? "#c9126b" : "#4b1d96");
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = isGhost ? 1.5 : 2;
        ctx.strokeRect(-boxW, -boxH, boxW * 2, boxH * 2);
      }
      ctx.restore();
    }

    function renderStencil(ctx, w, h, exportMode) {
      if (exportMode === "alpha") {
        ctx.clearRect(0, 0, w, h);
      } else {
        drawPaperBase(ctx, w, h);
      }

      if (!exportMode && symMode) {
        ctx.save();
        ctx.strokeStyle = activeBg === "paper" ? "rgba(201, 18, 107, 0.52)" : "rgba(255, 245, 79, 0.6)";
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(w / 2, 10);
        ctx.lineTo(w / 2, h - 10);
        ctx.stroke();
        ctx.restore();
      }

      placedStamps.forEach(function (item) {
        drawStampItem(ctx, item, false, exportMode || false);
      });

      if (!exportMode && hoverPos && !draggingStamp && !moveMode && finePointer) {
        var ghostAng = randomTilt ? 0 : (manualDeg * Math.PI / 180);
        drawStampItem(ctx, {
          stamp: activeStamp,
          ink: activeInk,
          scale: activeScale,
          x: hoverPos.x,
          y: hoverPos.y,
          angle: ghostAng,
          flip: activeFlip
        }, true, false);
        if (symMode && Math.abs(hoverPos.x - w / 2) > 20) {
          drawStampItem(ctx, {
            stamp: activeStamp,
            ink: activeInk,
            scale: activeScale,
            x: w - hoverPos.x,
            y: hoverPos.y,
            angle: -ghostAng,
            flip: !activeFlip
          }, true, false);
        }
      }

      if (exportMode === "with-bg") {
        ctx.save();
        ctx.fillStyle = activeBg === "paper" ? "#4b1d96" : "#fff54f";
        ctx.font = "bold 13px monospace";
        ctx.textAlign = "right";
        ctx.fillText("purrpurrmew.space ★", w - 18, h - 14);
        ctx.restore();
      }
    }

    function syncStencilUI() {
      try {
        if (placedStamps.length) sessionStorage.setItem(KALKA_SESSION_KEY, JSON.stringify(placedStamps));
        else sessionStorage.removeItem(KALKA_SESSION_KEY);
      } catch (e) {}
      syncSelectedInspector();
      renderStencil(stCtx, stCanvas.width, stCanvas.height, false);
      if (stHint) stHint.classList.toggle("is-gone", placedStamps.length > 0 || activeBg !== "paper");
      if (stStat) {
        var bgLbl = (BG_BOOK_META[activeBg] || BG_BOOK_META.paper).label;
        var symTxt = symMode ? " · симметрия ↔" : "";
        if (placedStamps.length === 0) {
          stStat.textContent = "фон: " + bgLbl + symTxt + " · кликни или нажми «🎲 собрать флеш»";
        } else {
          stStat.textContent = "слоёв: " + placedStamps.length + " · фон: " + bgLbl + symTxt + " · Ctrl+Z отмена";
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
        var hitR = it.type === "text"
          ? Math.max(46, it.text.length * 12 * it.scale)
          : Math.max(38, (stampBaseHeight(it.stamp) * 0.44) * it.scale);
        var dx = pt.x - it.x;
        var dy = pt.y - it.y;
        if (dx * dx + dy * dy <= hitR * hitR) return it;
      }
      return null;
    }

    syncStencilUI();

    stCanvas.addEventListener("pointermove", function (e) {
      var pt = canvasPoint(e);
      if (draggingStamp) {
        draggingStamp.x = pt.x - dragOffset.x;
        draggingStamp.y = pt.y - dragOffset.y;
        if (symMode) {
          var partner = getPairPartner(draggingStamp);
          if (partner) {
            partner.x = stCanvas.width - draggingStamp.x;
            partner.y = draggingStamp.y;
          }
        }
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
        selectedStamp = hit;
        if (hit) {
          draggingStamp = hit;
          dragOffset = { x: pt.x - hit.x, y: pt.y - hit.y };
          playSfx("click");
        }
        syncStencilUI();
        return;
      }

      var angle = randomTilt ? ((Math.random() - 0.5) * 0.55) : (manualDeg * Math.PI / 180);
      var useMirror = symMode && Math.abs(pt.x - stCanvas.width / 2) > 20;
      var pid = useMirror ? pairSeq++ : 0;
      var created = {
        stamp: activeStamp,
        ink: activeInk,
        scale: activeScale,
        opacity: activeOpacity,
        x: pt.x,
        y: pt.y,
        angle: angle,
        flip: activeFlip,
        pairId: pid
      };
      placedStamps.push(created);
      if (useMirror) {
        placedStamps.push({
          stamp: activeStamp,
          ink: activeInk,
          scale: activeScale,
          opacity: activeOpacity,
          x: stCanvas.width - pt.x,
          y: pt.y,
          angle: -angle,
          flip: !activeFlip,
          pairId: pid
        });
      }
      selectedStamp = created;
      if (e.pointerType === "mouse") {
        draggingStamp = created;
        dragOffset = { x: 0, y: 0 };
      }
      syncStencilUI();
      playSfx("stamp");
      hitSecret("kalka");
    });

    var releaseStampDrag = function (e) {
      if (!draggingStamp) return;
      draggingStamp = null;
      if (e && stCanvas.releasePointerCapture) { try { stCanvas.releasePointerCapture(e.pointerId); } catch (err) {} }
      syncStencilUI();
    };
    stCanvas.addEventListener("pointerup", releaseStampDrag);
    stCanvas.addEventListener("pointercancel", releaseStampDrag);

    function adjustScale(delta) {
      if (selectedStamp) {
        selectedStamp.scale = Math.max(0.3, Math.min(2.5, +(selectedStamp.scale + delta).toFixed(2)));
        if (symMode) {
          var p = getPairPartner(selectedStamp);
          if (p) p.scale = selectedStamp.scale;
        }
      } else {
        activeScale = Math.max(0.35, Math.min(2.3, +(activeScale + delta).toFixed(2)));
      }
      syncStencilUI();
    }

    function nudgeAngle(deltaDeg) {
      if (selectedStamp) {
        selectedStamp.angle += deltaDeg * Math.PI / 180;
        if (symMode) {
          var p = getPairPartner(selectedStamp);
          if (p) p.angle = -selectedStamp.angle;
        }
      } else {
        randomTilt = false;
        manualDeg = manualDeg + deltaDeg;
        if (manualDeg > 180) manualDeg -= 360;
        if (manualDeg < -180) manualDeg += 360;
      }
      syncStencilUI();
    }

    stCanvas.addEventListener("wheel", function (e) {
      if (!canvasArmed && !e.shiftKey && !e.altKey) return;
      e.preventDefault();
      if (e.shiftKey) adjustScale(e.deltaY < 0 ? 0.12 : -0.12);
      else nudgeAngle(e.deltaY < 0 ? 12 : -12);
    }, { passive: false });

    Array.prototype.slice.call(document.querySelectorAll("[data-stamp]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeStamp = btn.getAttribute("data-stamp");
        ensureStampImage(activeStamp);
        selectedStamp = null;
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
            hitSecret("kalka");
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
        if (selectedStamp) {
          selectedStamp.ink = activeInk;
          var p = getPairPartner(selectedStamp);
          if (p) p.ink = activeInk;
        }
        syncStencilUI();
        playSfx("click");
      });
    });

    Array.prototype.slice.call(document.querySelectorAll("[data-size]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var val = parseFloat(btn.getAttribute("data-size")) || 1;
        if (selectedStamp) {
          selectedStamp.scale = val;
          if (symMode) {
            var p = getPairPartner(selectedStamp);
            if (p) p.scale = val;
          }
        } else {
          activeScale = val;
        }
        syncStencilUI();
        playSfx("click");
      });
    });

    if (stScaleDown) stScaleDown.addEventListener("click", function () { adjustScale(-0.15); playSfx("click"); });
    if (stScaleUp) stScaleUp.addEventListener("click", function () { adjustScale(0.15); playSfx("click"); });
    if (stRotL) stRotL.addEventListener("click", function () { nudgeAngle(-15); playSfx("click"); });
    if (stRotR) stRotR.addEventListener("click", function () { nudgeAngle(15); playSfx("click"); });

    if (stFlipBtn) {
      stFlipBtn.addEventListener("click", function () {
        if (selectedStamp) {
          selectedStamp.flip = !selectedStamp.flip;
          if (symMode) {
            var p = getPairPartner(selectedStamp);
            if (p) p.flip = !selectedStamp.flip;
          }
        } else {
          activeFlip = !activeFlip;
        }
        syncStencilUI();
        playSfx("click");
      });
    }

    if (stLayerDown) {
      stLayerDown.addEventListener("click", function () {
        if (!selectedStamp) return;
        var idx = placedStamps.indexOf(selectedStamp);
        if (idx > 0) {
          placedStamps.splice(idx, 1);
          placedStamps.splice(idx - 1, 0, selectedStamp);
          syncStencilUI();
          playSfx("click");
        }
      });
    }
    if (stLayerUp) {
      stLayerUp.addEventListener("click", function () {
        if (!selectedStamp) return;
        var idx = placedStamps.indexOf(selectedStamp);
        if (idx !== -1 && idx < placedStamps.length - 1) {
          placedStamps.splice(idx, 1);
          placedStamps.splice(idx + 1, 0, selectedStamp);
          syncStencilUI();
          playSfx("click");
        }
      });
    }

    function deleteSelectedLayer() {
      if (!selectedStamp) return;
      var target = selectedStamp;
      var partner = symMode ? getPairPartner(target) : null;
      placedStamps = placedStamps.filter(function (it) { return it !== target && it !== partner; });
      selectedStamp = placedStamps.length ? placedStamps[placedStamps.length - 1] : null;
      syncStencilUI();
      playSfx("click");
    }
    function duplicateSelectedLayer() {
      if (!selectedStamp) return;
      var copy = {};
      Object.keys(selectedStamp).forEach(function (k) { copy[k] = selectedStamp[k]; });
      copy.x = Math.min(stCanvas.width - 30, copy.x + 22);
      copy.y = Math.min(stCanvas.height - 30, copy.y + 22);
      copy.pairId = 0;
      placedStamps.push(copy);
      selectedStamp = copy;
      syncStencilUI();
      playSfx("stamp");
      toast("слой продублирован ⧉");
    }
    if (stLayerDup) stLayerDup.addEventListener("click", duplicateSelectedLayer);
    if (stLayerDel) stLayerDel.addEventListener("click", deleteSelectedLayer);
    if (stAlpha) {
      stAlpha.addEventListener("input", function () {
        var op = Math.max(0.25, Math.min(1, Number(stAlpha.value) / 100));
        if (selectedStamp) {
          selectedStamp.opacity = op;
          if (symMode) {
            var p = getPairPartner(selectedStamp);
            if (p) p.opacity = op;
          }
        } else {
          activeOpacity = op;
        }
        syncStencilUI();
      });
    }

    if (stTiltBtn) {
      stTiltBtn.addEventListener("click", function () {
        randomTilt = !randomTilt;
        syncStencilUI();
        playSfx("click");
      });
    }

    if (stSymBtn) {
      stSymBtn.addEventListener("click", function () {
        symMode = !symMode;
        stSymBtn.classList.toggle("is-active", symMode);
        stSymBtn.setAttribute("aria-pressed", symMode ? "true" : "false");
        syncStencilUI();
        playSfx("click");
        toast(symMode ? "симметрия ↔ включена: элементы зеркалятся от центра" : "симметрия выключена");
      });
    }

    if (stMoveBtn) {
      stMoveBtn.addEventListener("click", function () {
        moveMode = !moveMode;
        stMoveBtn.classList.toggle("is-active", moveMode);
        stMoveBtn.setAttribute("aria-pressed", moveMode ? "true" : "false");
        stCanvas.classList.toggle("is-move", moveMode);
        syncStencilUI();
        playSfx("click");
        toast(moveMode ? "режим слоёв: нажми на любой элемент и тяни ★" : "режим штамповки: кликай, чтобы добавлять");
      });
    }

    /* добавление текстового слоя */
    if (stTextFontBtn) {
      stTextFontBtn.addEventListener("click", function () {
        textFontMode = textFontMode === "thorn" ? "pixel" : "thorn";
        stTextFontBtn.textContent = textFontMode === "thorn" ? "Thorn" : "Pixel";
        if (selectedStamp && selectedStamp.type === "text") {
          selectedStamp.font = textFontMode;
          syncStencilUI();
        }
        playSfx("click");
      });
    }
    function addTextLayer() {
      if (!stTextInput) return;
      var txt = stTextInput.value.trim();
      if (!txt) {
        toast("впиши короткое слово (например, purr или saratov)");
        stTextInput.focus();
        return;
      }
      var item = {
        type: "text",
        text: txt,
        font: textFontMode,
        ink: activeInk,
        scale: 1,
        x: stCanvas.width / 2,
        y: stCanvas.height * 0.78,
        angle: 0,
        flip: false,
        pairId: 0
      };
      placedStamps.push(item);
      selectedStamp = item;
      stTextInput.value = "";
      moveMode = true;
      if (stMoveBtn) {
        stMoveBtn.classList.add("is-active");
        stMoveBtn.setAttribute("aria-pressed", "true");
      }
      stCanvas.classList.add("is-move");
      syncStencilUI();
      playSfx("stamp");
      hitSecret("kalka");
      toast("надпись «" + txt + "» добавлена — можешь перетащить её на ленту ★");
    }
    if (stTextAddBtn) stTextAddBtn.addEventListener("click", addTextLayer);
    if (stTextInput) {
      stTextInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); addTextLayer(); }
      });
    }

    /* генератор готовой многослойной композиции «🎲 собрать флеш» */
    var MIX_BACKS = ["mod-bat-wings", "mod-angel-wings", "mod-thorn-wreath", "mod-cybersigil", "mod-goth-cross", "mod-moon-charms"];
    var MIX_CENTERS = [
      "sk-cyber-cat", "sk-thorn-heart", "sk-teeth", "sk-bunny", "sk-moth-roses",
      "sk-goth-eye", "sk-skull-wings", "sk-butterfly", "sk-bat", "sk-lotus",
      "sk-cherries", "sk-stars-cat", "sk-dagger", "sk-moon-cat", "sk-seraphim"
    ];
    var MIX_TOPS = ["mod-horns", "mod-halo", "mod-crown", "mod-bow", "mod-spider"];
    var MIX_BOTTOMS = ["mod-barbed-wire", "mod-chain-lock", "mod-ribbon", "mod-bandaid", "mod-teardrops", "mod-rose"];

    if (stMixBtn) {
      stMixBtn.addEventListener("click", function () {
        var cx = stCanvas.width / 2;
        var cy = stCanvas.height / 2 + 8;
        var back = pickRand(MIX_BACKS);
        var center = pickRand(MIX_CENTERS);
        var topAcc = pickRand(MIX_TOPS);
        var botAcc = pickRand(MIX_BOTTOMS);
        [back, center, topAcc, botAcc].forEach(ensureStampImage);

        placedStamps = [
          { stamp: back, ink: activeInk, scale: 1.48, x: cx, y: cy, angle: 0, flip: false, pairId: 0 },
          { stamp: center, ink: activeInk, scale: 1.05, x: cx, y: cy, angle: 0, flip: false, pairId: 0 },
          { stamp: topAcc, ink: activeInk, scale: 0.78, x: cx, y: cy - 118, angle: 0, flip: false, pairId: 0 },
          { stamp: botAcc, ink: activeInk, scale: 0.84, x: cx, y: cy + 124, angle: 0, flip: false, pairId: 0 }
        ];
        selectedStamp = placedStamps[1];
        moveMode = true;
        if (stMoveBtn) {
          stMoveBtn.classList.add("is-active");
          stMoveBtn.setAttribute("aria-pressed", "true");
        }
        stCanvas.classList.add("is-move");
        syncStencilUI();
        var stBoard = stCanvas.closest(".stencil__board");
        if (stBoard && !reduceMotion) {
          stBoard.classList.remove("is-mix-pop");
          void stBoard.offsetWidth;
          stBoard.classList.add("is-mix-pop");
        }
        sparkleBurst();
        playSfx("win");
        hitSecret("kalka");
        toast("собран флеш: " + (STAMP_LABELS[back] || back) + " + " + (STAMP_LABELS[center] || center) + " ★");
      });
    }

    function undoStamp() {
      if (!placedStamps.length) return;
      var last = placedStamps.pop();
      if (last && last.pairId && placedStamps.length && placedStamps[placedStamps.length - 1].pairId === last.pairId) {
        placedStamps.pop();
      }
      if (selectedStamp && placedStamps.indexOf(selectedStamp) === -1) {
        selectedStamp = placedStamps.length ? placedStamps[placedStamps.length - 1] : null;
      }
      syncStencilUI();
      playSfx("click");
    }

    if (stUndo) stUndo.addEventListener("click", undoStamp);

    document.addEventListener("keydown", function (e) {
      if ((dialog && dialog.open) || (clubWin && clubWin.open) || (moodWin && moodWin.open) || (secretsWin && secretsWin.open) || (ticketWin && ticketWin.open) || (welcomeWin && welcomeWin.open)) return;
      var tag = document.activeElement && document.activeElement.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key && e.key.toLowerCase() === "z") {
        if (!placedStamps.length) return;
        var rect = stCanvas.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          e.preventDefault();
          undoStamp();
          toast("последний шаг отменён");
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key && e.key.toLowerCase() === "d" && selectedStamp) {
        var rDup = stCanvas.getBoundingClientRect();
        if (rDup.bottom > 0 && rDup.top < window.innerHeight) {
          e.preventDefault();
          duplicateSelectedLayer();
        }
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedStamp) {
        var r2 = stCanvas.getBoundingClientRect();
        if (r2.bottom > 0 && r2.top < window.innerHeight) {
          e.preventDefault();
          deleteSelectedLayer();
          toast("выбранный слой удалён");
        }
      }
    });

    if (stClear) stClear.addEventListener("click", function () {
      if (!placedStamps.length) return;
      placedStamps = [];
      selectedStamp = null;
      syncStencilUI();
      playSfx("click");
      toast("холст очищен ★");
    });

    if (stBook) stBook.addEventListener("click", function () {
      if (!placedStamps.length) {
        toast("сначала собери эскиз или нажми «🎲 собрать флеш» ★");
        return;
      }
      var seen = {};
      var motifs = [];
      placedStamps.forEach(function (it) {
        var lbl = it.type === "text" ? ("надпись «" + it.text + "»") : (STAMP_LABELS[it.stamp] || it.stamp);
        if (!seen[lbl]) { seen[lbl] = true; motifs.push(lbl); }
      });
      var bgMeta = BG_BOOK_META[activeBg] || BG_BOOK_META.paper;
      if (bgMeta.pill) {
        bState.place = bgMeta.pill;
        selectBuilderPill("place", bgMeta.pill);
      }
      var prefix = activeBg === "paper" ? "собранный флеш: " : (bgMeta.label + ": ");
      jumpToBuilderWith(
        prefix + motifs.join(" + "),
        "придумаем вместе",
        "рецепт эскиза перенесён в запись ★ (можно ещё скачать .png и прикрепить в чат)"
      );
    });

    function exportStencilPng(mode, filename) {
      if (!placedStamps.length) {
        toast("сначала собери эскиз на листе ★");
        return;
      }
      try {
        var out = document.createElement("canvas");
        out.width = stCanvas.width;
        out.height = stCanvas.height;
        renderStencil(out.getContext("2d"), out.width, out.height, mode);
        var url = out.toDataURL("image/png");
        var a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        playSfx("win");
        toast("сохранено в " + filename + " ★");
      } catch (err) {
        toast("экспорт доступен при запуске через сервер (npm run dev / сайт)");
      }
    }

    if (stSave) stSave.addEventListener("click", function () {
      exportStencilPng("with-bg", activeBg === "paper" ? "purrmeow-kalka.png" : "purrmeow-primerka.png");
    });
    if (stSaveAlpha) stSaveAlpha.addEventListener("click", function () {
      exportStencilPng("alpha", "purrmeow-flash-sticker.png");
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
    scrollHooks.push(updateRail);
    updateRail();
  }

  /* ---------- живой пиксельный котик (облачко мыслей + режим oneko) ---------- */
  var nekoBtn = document.getElementById("neko-pet");
  var nekoImg = document.getElementById("neko-img");
  var nekoBubble = document.getElementById("neko-bubble");
  var liftBubbleAboveControls = function () {};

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

    /* пузырь котика не должен накрывать компактные кнопки, ссылки и поля под собой */
    function bubbleHitsControls(box) {
      var els = document.querySelectorAll("button, a[href], input, select, textarea, [role='button']");
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el === nekoBtn || nekoBubble === el || nekoBtn.contains(el) || nekoBubble.contains(el)) continue;
        if (el.offsetParent === null) continue;
        var st = window.getComputedStyle(el);
        if (st.visibility === "hidden" || st.display === "none" || Number(st.opacity) === 0) continue;
        var r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        if (r.height > 120) continue;
        if (r.bottom < 0 || r.top > window.innerHeight) continue;
        if (r.right < 0 || r.left > window.innerWidth) continue;
        if (r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top) return true;
      }
      return false;
    }

    liftBubbleAboveControls = function () {
      if (!nekoBubble || nekoBubble.hidden) return;
      if (nekoBubble.classList.contains("neko__bubble--below")) { nekoBubble.style.bottom = ""; return; }
      var lifts = [0, 36, 72, 108, 144, 180];
      for (var i = 0; i < lifts.length; i++) {
        nekoBubble.style.bottom = "calc(100% + " + (8 + lifts[i]) + "px)";
        if (!bubbleHitsControls(nekoBubble.getBoundingClientRect())) return;
      }
      nekoBubble.style.bottom = "";
    }

    /* при прокрутке подпись может снова накрыть кнопку — поднимаем её заново */
    var bubbleRaf = 0;
    function scheduleBubbleLift() {
      if (bubbleRaf || !nekoBubble || nekoBubble.hidden) return;
      bubbleRaf = window.requestAnimationFrame(function () {
        bubbleRaf = 0;
        liftBubbleAboveControls();
      });
    }
    window.addEventListener("scroll", scheduleBubbleLift, { passive: true });
    window.addEventListener("resize", scheduleBubbleLift, { passive: true });

    function nekoSay(text, ms) {
      if (!nekoBubble) { toast(text); return; }
      var rect = nekoBtn.getBoundingClientRect();
      alignBubble(rect.left + rect.width / 2, rect.top);
      nekoBubble.textContent = text;
      nekoBubble.hidden = false;
      liftBubbleAboveControls();
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(function () { nekoBubble.hidden = true; nekoBubble.style.bottom = ""; }, ms || 3200);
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
        hitSecret("neko");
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
        if (document.hidden) return;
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

/* ========================================================================
     v11: Личный мудборд, Книга секретов (0/7), Карта тела (#zona),
          Часы Саратова (UTC+4) + визиты, Генератор билета 9:16 для Stories
     ======================================================================== */

  function openDialogClean(dlg, focusEl) {
    if (!dlg || typeof dlg.showModal !== "function" || dlg.open) return;
    dlg._lastFocus = document.activeElement;
    dlg.showModal();
    document.body.classList.add("no-scroll");
    if (focusEl && typeof focusEl.focus === "function") focusEl.focus();
  }

  function bindDialogBackdropClose(dlg) {
    if (!dlg) return;
    dlg.addEventListener("close", function () {
      document.body.classList.remove("no-scroll");
      if (dlg._lastFocus && typeof dlg._lastFocus.focus === "function") {
        dlg._lastFocus.focus();
      }
      dlg._lastFocus = null;
    });
    dlg.addEventListener("click", function (e) {
      if (e.target !== dlg) return;
      var r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        playSfx("click");
        dlg.close();
      }
    });
  }

  /* ---------- 1. Личный мудборд (#moodboard-win) ---------- */
  var moodWin = document.getElementById("moodboard-win");
  var moodBtn = document.getElementById("moodboard-btn");
  var moodClose = document.getElementById("moodboard-close");
  var moodGrid = document.getElementById("moodboard-grid");
  var moodBookBtn = document.getElementById("moodboard-book");
  var moodClearBtn = document.getElementById("moodboard-clear");
  var builderMoodBtn = document.getElementById("builder-mood");

  syncMoodboardBadges();
  bindDialogBackdropClose(moodWin);

  function moodboardFigures() {
    var out = [];
    moodIds.forEach(function (id) {
      var found = allFigures.find(function (f) { return f.getAttribute("data-id") === id; });
      if (found) out.push(found);
    });
    return out;
  }

  function applyMoodboardToBooking() {
    var figs = moodboardFigures();
    if (!figs.length) {
      toast("мудборд пока пуст — отметь работы сердечком в лайтбоксе ♡");
      return;
    }
    var posts = [];
    var seen = {};
    figs.forEach(function (f) {
      var rawP = f.getAttribute("data-post");
      var p = rawP ? ("#" + rawP) : ("«" + (f.getAttribute("data-caption") || "работа") + "»");
      if (!seen[p]) { seen[p] = true; posts.push(p); }
    });
    if (moodWin && moodWin.open) moodWin.close();
    jumpToBuilderWith(
      "мудборд: посты " + posts.join(", "),
      "придумаем вместе",
      "мудборд (" + posts.join(", ") + ") перенесён в запись ★"
    );
  }

  function renderMoodboardModal() {
    if (!moodGrid) return;
    moodGrid.textContent = "";
    var figs = moodboardFigures();
    if (!figs.length) {
      var empty = document.createElement("p");
      empty.className = "moodboard__empty";
      empty.textContent = "Пока пусто ♡ Открой любую работу или эскиз и нажми «♡ в мудборд» — соберёшь подборку для записи.";
      moodGrid.appendChild(empty);
      return;
    }
    figs.forEach(function (fig) {
      var d = figureData(fig);
      var card = document.createElement("div");
      card.className = "mood-item";

      var openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "mood-item__open";
      var im = document.createElement("img");
      im.src = d.src;
      im.alt = d.alt;
      im.loading = "lazy";
      var cap = document.createElement("span");
      cap.className = "mood-item__cap";
      cap.textContent = (d.post ? ("#" + d.post + " ") : "★ ") + d.caption;
      openBtn.appendChild(im);
      openBtn.appendChild(cap);
      openBtn.addEventListener("click", function () {
        if (moodWin && moodWin.open) moodWin.close();
        openLightbox(fig, figs);
      });

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "mood-item__del";
      delBtn.setAttribute("aria-label", "убрать " + d.caption + " из мудборда");
      delBtn.textContent = "×";
      delBtn.addEventListener("click", function () {
        toggleMoodId(d.id, d.caption);
        renderMoodboardModal();
      });

      card.appendChild(openBtn);
      card.appendChild(delBtn);
      moodGrid.appendChild(card);
    });
  }

  if (moodBtn && moodWin) {
    moodBtn.addEventListener("click", function () {
      renderMoodboardModal();
      playSfx("open");
      openDialogClean(moodWin, moodClose);
    });
  }
  if (moodClose && moodWin) moodClose.addEventListener("click", function () { playSfx("click"); moodWin.close(); });
  if (moodBookBtn) moodBookBtn.addEventListener("click", applyMoodboardToBooking);
  if (builderMoodBtn) builderMoodBtn.addEventListener("click", applyMoodboardToBooking);
  var moodExportBtn = document.getElementById("moodboard-export");
  if (moodExportBtn) {
    moodExportBtn.addEventListener("click", function () {
      var figs = moodboardFigures();
      if (!figs.length) {
        toast("мудборд пуст — сначала отметь понравившиеся работы сердечком ♡");
        return;
      }
      var items = figs.slice(0, 9).map(figureData);
      var loaded = new Array(items.length);
      var left = items.length;
      var finish = function () {
        try {
          var cols = items.length === 1 ? 1 : (items.length <= 4 ? 2 : 3);
          var rows = Math.ceil(items.length / cols);
          var W = 1080;
          var pad = 44;
          var gap = 24;
          var headH = 128;
          var footH = 88;
          var cellW = Math.floor((W - pad * 2 - gap * (cols - 1)) / cols);
          var imgH = Math.round(cellW * 1.18);
          var cellH = imgH + 46;
          var H = headH + pad + rows * cellH + (rows - 1) * gap + pad + footH;

          var cv = document.createElement("canvas");
          cv.width = W;
          cv.height = H;
          var ctx = cv.getContext("2d");

          ctx.fillStyle = "#189a18";
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = "#000000";
          ctx.fillRect(0, 0, W, headH);
          ctx.fillStyle = "#ff8fc8";
          ctx.fillRect(0, headH - 6, W, 6);
          ctx.fillStyle = "#fff54f";
          ctx.font = '400 54px "PurrThorn", Impact, sans-serif';
          ctx.textAlign = "center";
          ctx.fillText("♡ МОЙ МУДБОРД · PURRMEOW TATTOOS", W / 2, 72);
          ctx.fillStyle = "#ffffff";
          ctx.font = '700 20px "PurrPixel", monospace';
          ctx.fillText("САРАТОВ · ПОДБОРКА ДЛЯ @SAPPYVAMP (" + figs.length + " ШТ.)", W / 2, 108);

          items.forEach(function (d, i) {
            var r = Math.floor(i / cols);
            var c = i % cols;
            var x = pad + c * (cellW + gap);
            var y = headH + pad + r * (cellH + gap);

            ctx.fillStyle = "#0b5d0b";
            ctx.fillRect(x + 8, y + 8, cellW, cellH);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(x, y, cellW, cellH);
            ctx.lineWidth = 4;
            ctx.strokeStyle = "#000000";
            ctx.strokeRect(x, y, cellW, cellH);

            var im = loaded[i];
            if (im && im.naturalWidth) {
              var tr = (cellW - 16) / (imgH - 8);
              var sr = im.naturalWidth / im.naturalHeight;
              var sx = 0, sy = 0, sw = im.naturalWidth, sh = im.naturalHeight;
              if (sr > tr) { sw = sh * tr; sx = (im.naturalWidth - sw) / 2; }
              else { sh = sw / tr; sy = (im.naturalHeight - sh) / 2; }
              ctx.drawImage(im, sx, sy, sw, sh, x + 8, y + 8, cellW - 16, imgH - 8);
            }
            ctx.fillStyle = "#000000";
            ctx.font = '700 18px "PurrPixel", monospace';
            ctx.textAlign = "left";
            var cap = (d.post ? ("#" + d.post + " ") : "★ ") + d.caption;
            if (cap.length > 22) cap = cap.slice(0, 21) + "…";
            ctx.fillText(cap, x + 10, y + imgH + 30);
          });

          ctx.fillStyle = "#000000";
          ctx.fillRect(0, H - footH, W, footH);
          ctx.fillStyle = "#fff54f";
          ctx.fillRect(0, H - footH, W, 6);
          ctx.fillStyle = "#ffffff";
          ctx.font = '400 36px "PurrThorn", Impact, sans-serif';
          ctx.textAlign = "center";
          ctx.fillText("PURRPURRMEW.SPACE  ·  @PURRPURRMEW", W / 2, H - 28);

          var a = document.createElement("a");
          a.href = cv.toDataURL("image/png");
          a.download = "purrmeow-moodboard.png";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          playSfx("win");
          toast("коллаж мудборда сохранён в purrmeow-moodboard.png ★");
        } catch (err) {
          toast("экспорт доступен при запуске через сервер (npm run dev / сайт)");
        }
      };

      items.forEach(function (d, idx) {
        var im = new Image();
        im.onload = function () { loaded[idx] = im; if (--left === 0) finish(); };
        im.onerror = function () { loaded[idx] = null; if (--left === 0) finish(); };
        im.src = d.src;
      });
    });
  }
  if (moodClearBtn) {
    moodClearBtn.addEventListener("click", function () {
      if (!moodIds.length) return;
      moodIds = [];
      saveMoodboard();
      renderMoodboardModal();
      playSfx("click");
      toast("мудборд очищен");
    });
  }

  /* ---------- 2. Книга секретов (0/7) + награда VAMPIRIC PACK ---------- */
  var SECRETS_KEY = "purrmeow-secrets";
  var SECRETS_DEF = [
    { id: "healed", title: "Поймай заживчик", hint: "сдвинь шторку #zazhivchik до зажившего края" },
    { id: "neko", title: "Свободу котику", hint: "двойной клик по пиксельному котику внизу" },
    { id: "sticker", title: "Мастер наклеек", hint: "переклей любой стикер на странице в новое место" },
    { id: "kalka", title: "Примерочная", hint: "поставь штамп в #kalka или загрузи своё фото" },
    { id: "roulette", title: "Испытай судьбу", hint: "покрути тату-рулетку в разделе записи" },
    { id: "moodboard", title: "Собери вайб", hint: "отметь работу в мудборде ♡ или прыгни по тегу в лайтбоксе" },
    { id: "club", title: "Тайный пропуск", hint: "набери purr на клавиатуре или кликни ×3 по бейджу в подвале" }
  ];

  var foundSecrets = {};
  try {
    var rawSec = JSON.parse(localStorage.getItem(SECRETS_KEY) || "{}");
    if (rawSec && typeof rawSec === "object") foundSecrets = rawSec;
  } catch (e) { foundSecrets = {}; }

  var secretsBtn = document.getElementById("secrets-btn");
  var secretsWin = document.getElementById("secrets-win");
  var secretsClose = document.getElementById("secrets-close");
  var secretsListEl = document.getElementById("secrets-list");
  var secretsFillEl = document.getElementById("secrets-fill");
  var secretsCountEl = document.getElementById("secrets-count");
  var secretsLeadEl = document.getElementById("secrets-lead");
  var secretsRewardEl = document.getElementById("secrets-reward");
  var secretsApplySkinBtn = document.getElementById("secrets-apply-skin");
  var secretsPlayTrackBtn = document.getElementById("secrets-play-track");
  var skinVampBtn = document.getElementById("skin-vamp-btn");
  var stampSecretBtn = document.getElementById("stamp-secret");
  var ticketVampBtn = document.getElementById("ticket-theme-vamp");

  bindDialogBackdropClose(secretsWin);

  function secretCount() {
    var c = 0;
    SECRETS_DEF.forEach(function (s) { if (foundSecrets[s.id]) c++; });
    return c;
  }

  function applySecretsRewards() {
    var n = secretCount();
    var unlocked = n >= 5;
    if (secretsBtn) {
      secretsBtn.textContent = (unlocked ? "☾ " : "★ ") + n + "/" + SECRETS_DEF.length;
      secretsBtn.classList.toggle("is-unlocked", unlocked);
    }
    if (unlocked) {
      unlockSecretTrack();
      if (skinVampBtn) skinVampBtn.hidden = false;
      if (stampSecretBtn) stampSecretBtn.hidden = false;
      if (ticketVampBtn) ticketVampBtn.hidden = false;
    }
  }

  function renderSecretsModal() {
    var n = secretCount();
    var unlocked = n >= 5;
    if (secretsFillEl) secretsFillEl.style.width = Math.round((n / SECRETS_DEF.length) * 100) + "%";
    if (secretsCountEl) secretsCountEl.textContent = n + " / " + SECRETS_DEF.length;
    if (secretsLeadEl) {
      if (n === SECRETS_DEF.length) {
        secretsLeadEl.textContent = "ПОЛНАЯ КОЛЛЕКЦИЯ 7/7! Ты знаешь purrmeow tattoos лучше всех ♡";
      } else if (unlocked) {
        secretsLeadEl.textContent = "Награда открыта! Скин «вампирик», 4-й трек и штамп клыков уже ждут тебя ниже (осталось дособирать " + (SECRETS_DEF.length - n) + ").";
      } else {
        secretsLeadEl.textContent = "Найди 5 из 7 секретов сайта — откроешь секретный скин «вампирик», 4-й чиптюн-трек и штамп клыков в примерочной!";
      }
    }
    if (secretsRewardEl) secretsRewardEl.hidden = !unlocked;

    if (secretsListEl) {
      secretsListEl.textContent = "";
      SECRETS_DEF.forEach(function (s) {
        var done = Boolean(foundSecrets[s.id]);
        var li = document.createElement("li");
        li.className = "secret-row" + (done ? " is-done" : "");
        var chk = document.createElement("span");
        chk.className = "secret-row__chk";
        chk.textContent = done ? "✓" : "?";
        var box = document.createElement("div");
        var t = document.createElement("span");
        t.className = "secret-row__title";
        t.textContent = s.title;
        var h = document.createElement("span");
        h.className = "secret-row__hint";
        h.textContent = s.hint;
        box.appendChild(t);
        box.appendChild(h);
        li.appendChild(chk);
        li.appendChild(box);
        secretsListEl.appendChild(li);
      });
    }
  }

  onSecretHit = function (id) {
    if (!id || foundSecrets[id]) return;
    var before = secretCount();
    foundSecrets[id] = true;
    try { localStorage.setItem(SECRETS_KEY, JSON.stringify(foundSecrets)); } catch (e) {}
    applySecretsRewards();
    var after = secretCount();
    if (secretsWin && secretsWin.open) renderSecretsModal();
    if (before < 5 && after >= 5) {
      sparkleBurst();
      playSfx("win");
      toast("★ 5/7 СЕКРЕТОВ! Открыт скин «вампирик», 4-й трек и штамп клыков ☾");
    } else if (after === SECRETS_DEF.length) {
      sparkleBurst();
      playSfx("win");
      toast("★ 7/7 ВСЕ СЕКРЕТЫ НАЙДЕНЫ! Ты легенда purrmeow ♡");
    }
  };

  applySecretsRewards();

  if (secretsBtn && secretsWin) {
    secretsBtn.addEventListener("click", function () {
      renderSecretsModal();
      playSfx("open");
      openDialogClean(secretsWin, secretsClose);
    });
  }
  if (secretsClose && secretsWin) secretsClose.addEventListener("click", function () { playSfx("click"); secretsWin.close(); });
  if (secretsApplySkinBtn) {
    secretsApplySkinBtn.addEventListener("click", function () {
      applySkin("vamp", true);
      if (secretsWin && secretsWin.open) secretsWin.close();
    });
  }
  if (secretsPlayTrackBtn) {
    secretsPlayTrackBtn.addEventListener("click", function () {
      unlockSecretTrack();
      trackIndex = TRACKS.length - 1;
      stepIndex = 0;
      startSynth();
      if (secretsWin && secretsWin.open) secretsWin.close();
    });
  }

  /* ---------- 3. Интерактивная карта тела (#zona) ---------- */
  var ZONE_INFO = {
    "рука": {
      title: "РУКА (ПРЕДПЛЕЧЬЕ / ЗАПЯСТЬЕ)",
      level: 2,
      pain: "2/5 · спокойно",
      feel: "Внешняя сторона предплечья — одна из самых спокойных зон для первой тату; на косточке запястья и внутреннем сгибе локтя ощущается острее (3–4/5).",
      time: "1–3 часа (зависит от размера и деталей)",
      wear: "футболка или рубашка с закатываемым рукавом",
      heal: "быстрое и спокойное — старайся не тереть тугим манжетом и ремешком часов.",
      kalkaBg: ""
    },
    "плечо": {
      title: "ПЛЕЧО",
      level: 2,
      pain: "2/5 · комфортно",
      feel: "Комфортная ровная зона: ощущения мягкие, кожа здесь почти не растягивается при движении, поэтому заживать ей спокойно.",
      time: "1–3 часа",
      wear: "майка или свободная футболка, которую легко сдвинуть с плеча",
      heal: "очень ровное — первые дни лучше без тяжёлого рюкзака на это плечо.",
      kalkaBg: ""
    },
    "грудь": {
      title: "ГРУДЬ И КЛЮЧИЦЫ",
      level: 4,
      pain: "4/5 · чувствительно",
      feel: "На мягкой области груди умеренно (3/5), а ближе к грудине и ключицам кожа тонкая прямо над костью — там пощипывает заметно сильнее (4–5/5).",
      time: "1–4 часа (зависит от масштаба)",
      wear: "свободная рубашка на пуговицах или топ без тугих лямок",
      heal: "кожа тонкая — выбирай мягкий хлопок без жёстких швов и косточек.",
      kalkaBg: "chest"
    },
    "живот": {
      title: "ЖИВОТ И РЁБРА",
      level: 4,
      pain: "4/5 · чувствительно",
      feel: "Одна из самых чувствительных зон из-за тонкой кожи, близости рёбер и движения при дыхании — зато тонкий контур и графика сидят здесь очень выразительно.",
      time: "1.5–4 часа",
      wear: "мягкие штаны с низкой посадкой и свободный верх",
      heal: "следи, чтобы пояс джинсов и ремень не давили на свежий контур.",
      kalkaBg: "belly"
    },
    "спина": {
      title: "СПИНА",
      level: 3,
      pain: "3/5 · умеренно",
      feel: "По лопаткам обычно спокойно (2–3/5), ближе к позвоночнику и нижним рёбрам сильнее чувствуется вибрация (4/5).",
      time: "от 1 часа (мини) до 3–5 часов (крупное)",
      wear: "толстовка на молнии или рубашка (можно надеть задом наперёд)",
      heal: "для крема может пригодиться помощь близких; первые пару ночей лучше спать на боку.",
      kalkaBg: "back"
    },
    "нога": {
      title: "НОГА (БЕДРО / ГОЛЕНЬ / КОЛЕНО)",
      level: 3,
      pain: "3/5 · умеренно",
      feel: "Внешнее бедро и икра переносятся спокойно (2–3/5), передняя кость голени, колено и щиколотка заметно острее (4/5).",
      time: "1.5–4 часа",
      wear: "шорты или широкие штаны, которые легко поднять выше колена",
      heal: "на голени и щиколотке возможен лёгкий отёк пару дней — носи свободные штаны.",
      kalkaBg: ""
    },
    "шея": {
      title: "ШЕЯ",
      level: 4,
      pain: "4/5 · чувствительно",
      feel: "Сзади обычно умеренно (3/5), сбоку и спереди кожа тонкая с ощутимой вибрацией (4–5/5).",
      time: "1–2.5 часа",
      wear: "футболка с открытым воротом и резинка для длинных волос",
      heal: "береги от жёстких воротников, шарфов и прямого солнца (после заживления — SPF).",
      kalkaBg: ""
    }
  };

  var bmapBtns = Array.prototype.slice.call(document.querySelectorAll("[data-bzone]"));
  var bmapShapes = Array.prototype.slice.call(document.querySelectorAll("[data-bzone-shape]"));
  var bmapZoneName = document.getElementById("bmap-zone-name");
  var bmapPain = document.getElementById("bmap-pain");
  var bmapPainMeter = document.getElementById("bmap-pain-meter");
  var bmapFeel = document.getElementById("bmap-feel");
  var bmapTime = document.getElementById("bmap-time");
  var bmapWear = document.getElementById("bmap-wear");
  var bmapHeal = document.getElementById("bmap-heal");
  var bmapThumbs = document.getElementById("bmap-thumbs");
  var bmapWorksHead = document.getElementById("bmap-works-head");
  var bmapBookBtn = document.getElementById("bmap-book");
  var bmapTryBtn = document.getElementById("bmap-try");
  var activeBodyZone = "рука";

  function selectBodyZone(zone, announce) {
    var info = ZONE_INFO[zone];
    if (!info) return;
    activeBodyZone = zone;
    bmapBtns.forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-bzone") === zone);
    });
    bmapShapes.forEach(function (s) {
      s.classList.toggle("is-active", s.getAttribute("data-bzone-shape") === zone);
    });
    if (bmapZoneName) bmapZoneName.textContent = info.title;
    if (bmapPain) bmapPain.textContent = info.pain;
    if (bmapPainMeter) {
      bmapPainMeter.className = "bmap__meter is-lv" + (info.level || 2);
      var bars = bmapPainMeter.querySelectorAll("i");
      for (var bi = 0; bi < bars.length; bi++) {
        bars[bi].classList.toggle("is-on", bi < (info.level || 2));
      }
    }
    if (bmapFeel) bmapFeel.textContent = info.feel;
    if (bmapTime) bmapTime.textContent = info.time;
    if (bmapWear) bmapWear.textContent = info.wear;
    if (bmapHeal) bmapHeal.textContent = info.heal;
    if (bmapTryBtn) bmapTryBtn.hidden = !info.kalkaBg;

    if (bmapThumbs) {
      bmapThumbs.textContent = "";
      var matched = allFigures.filter(function (f) {
        return f.getAttribute("data-zone") === zone && f.getAttribute("data-kind") !== "process";
      });
      var listToRender = matched.length ? matched : sheetFigures.slice(0, 4);
      if (bmapWorksHead) {
        bmapWorksHead.textContent = matched.length
          ? ("кадры из архива на этой зоне (" + listToRender.length + ", клик — лупа):")
          : "пока нет фото на этой зоне — смотри свободные листы:";
      }
      listToRender.forEach(function (fig) {
        var d = figureData(fig);
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bmap__thumb";
        var im = document.createElement("img");
        im.src = d.src;
        im.alt = d.alt;
        im.loading = "lazy";
        var sp = document.createElement("span");
        sp.textContent = (d.post ? ("#" + d.post + " ") : "★ ") + d.caption;
        btn.appendChild(im);
        btn.appendChild(sp);
        btn.addEventListener("click", function () { openLightbox(fig, listToRender); });
        bmapThumbs.appendChild(btn);
      });
    }
    if (announce) playSfx("click");
  }

  if (bmapBtns.length) {
    selectBodyZone("рука", false);
    bmapBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectBodyZone(btn.getAttribute("data-bzone"), true);
      });
    });
    bmapShapes.forEach(function (sh) {
      sh.addEventListener("click", function () {
        selectBodyZone(sh.getAttribute("data-bzone-shape"), true);
      });
    });
  }
  if (bmapBookBtn) {
    bmapBookBtn.addEventListener("click", function () {
      bState.place = activeBodyZone;
      selectBuilderPill("place", activeBodyZone);
      jumpToBuilderWith("зона с карты тела: " + activeBodyZone, null, "зона «" + activeBodyZone + "» подставлена в запись ★");
    });
  }
  if (bmapTryBtn) {
    bmapTryBtn.addEventListener("click", function () {
      var info = ZONE_INFO[activeBodyZone];
      if (!info || !info.kalkaBg) return;
      var bgTarget = document.querySelector('[data-bg="' + info.kalkaBg + '"]');
      if (bgTarget) bgTarget.click();
      var kalkaEl = document.getElementById("kalka");
      if (kalkaEl) kalkaEl.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      toast("примерочная открыта с макетом: " + activeBodyZone + " ✦");
    });
  }

  /* ---------- 4. Живые часы Саратова (UTC+4) + ночная смена + визиты ---------- */
  var saratovClockEl = document.getElementById("saratov-clock");
  var tickerA = document.getElementById("ticker-a");
  var tickerB = document.getElementById("ticker-b");
  var isSaratovNight = false;

  function getSaratovParts() {
    var now = new Date();
    try {
      var fmt = new Intl.DateTimeFormat("ru-RU", {
        timeZone: "Europe/Saratov",
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour12: false
      });
      var parts = {};
      fmt.formatToParts(now).forEach(function (p) { parts[p.type] = p.value; });
      return {
        hour: Number(parts.hour),
        hhmm: parts.hour + ":" + parts.minute,
        dateStr: parts.day + "." + parts.month + "." + parts.year
      };
    } catch (e) {
      var utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
      var sDate = new Date(utcMs + 4 * 3600000);
      var pad2 = function (n) { return String(n).padStart(2, "0"); };
      return {
        hour: sDate.getHours(),
        hhmm: pad2(sDate.getHours()) + ":" + pad2(sDate.getMinutes()),
        dateStr: pad2(sDate.getDate()) + "." + pad2(sDate.getMonth() + 1) + "." + sDate.getFullYear()
      };
    }
  }

  function updateSaratovClock() {
    var p = getSaratovParts();
    var night = p.hour >= 22 || p.hour < 7;
    if (saratovClockEl) {
      saratovClockEl.textContent = "Саратов " + p.hhmm + (night ? " ☾" : " ☀");
      saratovClockEl.classList.toggle("is-night", night);
    }
    if (night && !isSaratovNight) {
      isSaratovNight = true;
      var nightBanner = "★ НОЧНАЯ СМЕНА В САРАТОВЕ ☾ РИСУЮ ЭСКИЗЫ ПОД ЛУНОЙ ★ ЗАПИСЬ @SAPPYVAMP ★ PURRMEOW TATTOOS ★ ";
      if (tickerA) tickerA.textContent = nightBanner + nightBanner;
      if (tickerB) tickerB.textContent = nightBanner + nightBanner;
    }
  }
  updateSaratovClock();
  setInterval(updateSaratovClock, 30000);

  /* память повторных визитов и приветствие котика */
  var VISIT_KEY = "purrmeow-visits";
  var visitGreeting = "";
  try {
    var vData = JSON.parse(localStorage.getItem(VISIT_KEY) || "null") || { count: 0, last: "" };
    var todayKey = getSaratovParts().dateStr;
    var sessionSeen = sessionStorage.getItem("purrmeow-session") === "1";
    if (!sessionSeen) {
      vData.count = (Number(vData.count) || 0) + 1;
      var returning = vData.count >= 2;
      vData.last = todayKey;
      localStorage.setItem(VISIT_KEY, JSON.stringify(vData));
      sessionStorage.setItem("purrmeow-session", "1");
      if (returning) {
        visitGreeting = "о, снова ты! визит #" + vData.count + " · привет ♡";
      } else if (isSaratovNight && !document.documentElement.getAttribute("data-skin")) {
        visitGreeting = "в Саратове ночь ☾ попробуй скин «ночь»!";
      }
    }
  } catch (e) {}

  if (visitGreeting && nekoBtn) {
    var greeted = false;
    var tryGreet = function () {
      if (greeted || !barWrap || !barWrap.classList.contains("is-shown")) return;
      greeted = true;
      var gi = scrollHooks.indexOf(tryGreet);
      if (gi !== -1) scrollHooks.splice(gi, 1);
      setTimeout(function () {
        if (nekoBubble) {
          var rect = nekoBtn.getBoundingClientRect();
          nekoBubble.classList.remove("neko__bubble--left", "neko__bubble--right", "neko__bubble--below");
          if (rect.left < 140) nekoBubble.classList.add("neko__bubble--left");
          nekoBubble.textContent = visitGreeting;
          nekoBubble.hidden = false;
          liftBubbleAboveControls();
          setTimeout(function () { nekoBubble.hidden = true; nekoBubble.style.bottom = ""; }, 4200);
        }
      }, 650);
    };
    scrollHooks.push(tryGreet);
  }

  /* ---------- 5. Генератор вертикального билета-пророчества 9:16 (PNG) ---------- */
  var ticketBtn = document.getElementById("roulette-ticket");
  var ticketWin = document.getElementById("ticket-win");
  var ticketClose = document.getElementById("ticket-close");
  var ticketCanvas = document.getElementById("ticket-canvas");
  var ticketCtx = ticketCanvas ? ticketCanvas.getContext("2d") : null;
  var ticketDlBtn = document.getElementById("ticket-download");
  var ticketShareBtn = document.getElementById("ticket-share");
  var ticketRerollBtn = document.getElementById("ticket-reroll");
  var ticketBookBtn = document.getElementById("ticket-book");
  var ticketThemeBtns = Array.prototype.slice.call(document.querySelectorAll("[data-ticket-theme]"));
  var ticketArtBtns = Array.prototype.slice.call(document.querySelectorAll("[data-ticket-art]"));
  var ticketNameInput = document.getElementById("ticket-name");

  bindDialogBackdropClose(ticketWin);

  var MOTIF_IMAGES = {
    "зубки": "images/tattoos/teeth-fresh.webp",
    "терновое сердце": "images/tattoos/thorn-heart.webp",
    "кибер-котик": "images/tattoos/cyber-cat.webp",
    "мотылёк и цветы": "images/tattoos/moth-roses.webp",
    "ножницы с бантом": "images/tattoos/scissors.webp",
    "звёзды и котик": "images/tattoos/stars-cat.webp",
    "зайка": "images/tattoos/bunny.webp",
    "страшилка": "images/tattoos/horror.webp",
    "бабочка": "images/tattoos/butterfly.webp",
    "колючая ветка": "images/tattoos/thorn-branch.webp",
    "солнце и луна": "images/tattoos/sun-moon.webp",
    "кинжал в шипах": "images/sketches/sketch-pink.webp",
    "череп с крыльями": "images/sketches/sketch-pink.webp",
    "паутинка и звёзды": "images/sketches/sketch-stars.webp",
    "лотос с сердечком": "images/tattoos/lotus.webp",
    "летучая мышь": "images/sketches/sketch-more.webp",
    "готический глаз": "images/sketches/sketch-stars.webp",
    "котик на луне": "images/tattoos/stars-cat.webp",
    "паук и лилия": "images/sketches/sketch-more.webp",
    "вишенки в шипах": "images/tattoos/thorn-heart.webp",
    "серафим": "images/tattoos/seraphim.webp"
  };

  var TICKET_PALETTES = {
    green: { bg: "#189a18", shade: "#0b5d0b", card: "#ffffff", ink: "#000000", hi: "#fff54f", hiInk: "#000000", acc: "#ff8fc8", accInk: "#000000", title: "#000000" },
    night: { bg: "#0c0c10", shade: "#c9126b", card: "#15151d", ink: "#f4f4f4", hi: "#fff54f", hiInk: "#000000", acc: "#ff8fc8", accInk: "#000000", title: "#ff8fc8" },
    zine:  { bg: "#f1eee5", shade: "#000000", card: "#ffffff", ink: "#000000", hi: "#fff54f", hiInk: "#000000", acc: "#ff8fc8", accInk: "#000000", title: "#000000" },
    vamp:  { bg: "#0b0508", shade: "#8f0024", card: "#16090e", ink: "#fff7f4", hi: "#ff1e4d", hiInk: "#ffffff", acc: "#ff9eb5", accInk: "#000000", title: "#ff1e4d" }
  };

  var ticketTheme = "green";
  var ticketArtMode = "pixel";
  var ticketImgCache = {};

  function currentTicketData() {
    if (lastRoll) return lastRoll;
    var m = (reelMotifEl && reelMotifEl.textContent) || "кибер-котик";
    var pLabel = (reelPlaceEl && reelPlaceEl.textContent) || "предплечье";
    var sLabel = (reelSizeEl && reelSizeEl.textContent) || "8–15 см";
    var foundP = R_PLACES.find(function (x) { return x.label === pLabel; }) || { label: pLabel, pill: "рука" };
    var foundS = R_SIZES.find(function (x) { return x.label === sLabel; }) || { label: sLabel, full: "средний (8–15 см)" };
    return { motif: m, place: foundP, size: foundS };
  }

  function loadTicketImage(src, cb) {
    if (ticketImgCache[src] && ticketImgCache[src].complete) { cb(ticketImgCache[src]); return; }
    var im = new Image();
    im.decoding = "async";
    im.onload = function () { ticketImgCache[src] = im; cb(im); };
    im.onerror = function () { cb(null); };
    im.src = src;
  }

  function drawTicketSpark(ctx, x, y, r, color) {
    var ir = r * 0.2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + ir, y - ir);
    ctx.lineTo(x + r, y); ctx.lineTo(x + ir, y + ir);
    ctx.lineTo(x, y + r); ctx.lineTo(x - ir, y + ir);
    ctx.lineTo(x - r, y); ctx.lineTo(x - ir, y - ir);
    ctx.closePath();
    ctx.fill();
  }

  function drawProphecyTicket() {
    if (!ticketCanvas || !ticketCtx) return;
    var data = currentTicketData();
    var pal = TICKET_PALETTES[ticketTheme] || TICKET_PALETTES.green;
    var isPixelArt = ticketArtMode !== "photo";
    var imgSrc = isPixelArt ? (MOTIF_PIXELS[data.motif] || "images/roulette/cyber-cat.webp") : (MOTIF_IMAGES[data.motif] || MOTIF_PIXELS[data.motif]);

    var render = function (photo) {
      var ctx = ticketCtx;
      var W = ticketCanvas.width;
      var H = ticketCanvas.height;

      // 1. Background + sparkles
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, W, H);
      for (var sy = 90; sy < H - 80; sy += 260) {
        for (var sx = 70; sx < W - 40; sx += 280) {
          drawTicketSpark(ctx, sx, sy, 18, "rgba(255,255,255,0.28)");
          drawTicketSpark(ctx, sx + 120, sy + 110, 14, pal.acc);
        }
      }

      // 2. Top black ticker strip
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, W, 68);
      ctx.fillStyle = pal.acc;
      ctx.fillRect(0, 68, W, 6);
      ctx.fillStyle = pal.hi;
      ctx.font = '700 24px "PurrPixel", monospace';
      ctx.textAlign = "center";
      ctx.fillText("★ PURRMEOW TATTOOS · САРАТОВ · ПРОРОЧЕСТВО ★", W / 2, 44);

      // 3. Main ticket sheet with hard offset shadow & notch cutouts
      var tx = 72, ty = 126, tw = W - 144, th = H - 252;
      ctx.fillStyle = pal.shade;
      ctx.fillRect(tx + 18, ty + 18, tw, th);
      ctx.fillStyle = pal.card;
      ctx.fillRect(tx, ty, tw, th);
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#000000";
      ctx.strokeRect(tx, ty, tw, th);

      // Top checkerboard band inside ticket
      var chkSize = 18;
      for (var cx = tx + 4; cx < tx + tw - 4; cx += chkSize) {
        var idx = Math.floor((cx - tx) / chkSize);
        ctx.fillStyle = idx % 2 === 0 ? "#000000" : pal.hi;
        ctx.fillRect(cx, ty + 4, Math.min(chkSize, tx + tw - 4 - cx), chkSize);
        ctx.fillStyle = idx % 2 === 0 ? pal.hi : "#000000";
        ctx.fillRect(cx, ty + 4 + chkSize, Math.min(chkSize, tx + tw - 4 - cx), chkSize);
      }

      // Kicker pill
      ctx.fillStyle = "#000000";
      ctx.fillRect(tx + 54, ty + 68, tw - 108, 62);
      ctx.strokeStyle = pal.acc;
      ctx.lineWidth = 4;
      ctx.strokeRect(tx + 54, ty + 68, tw - 108, 62);
      ctx.fillStyle = pal.acc;
      ctx.font = '700 24px "PurrPixel", monospace';
      ctx.textAlign = "center";
      ctx.fillText("★ ОФИЦИАЛЬНОЕ ПРОРОЧЕСТВО PURRMEOW ★", W / 2, ty + 108);

      // 4. Framed real photo in center
      var pw = 510, ph = 640;
      var px = Math.round((W - pw) / 2);
      var py = ty + 174;
      ctx.save();
      ctx.translate(W / 2, py + ph / 2);
      ctx.rotate(-0.025);
      ctx.fillStyle = "#000000";
      ctx.fillRect(-pw / 2 - 14 + 14, -ph / 2 - 14 + 14, pw + 28, ph + 56);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-pw / 2 - 14, -ph / 2 - 14, pw + 28, ph + 56);
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#000000";
      ctx.strokeRect(-pw / 2 - 14, -ph / 2 - 14, pw + 28, ph + 56);
      if (photo && photo.naturalWidth) {
        if (isPixelArt) {
          ctx.fillStyle = "#faf6ff";
          ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
          ctx.strokeStyle = "rgba(75, 29, 150, 0.12)";
          ctx.lineWidth = 2;
          for (var gx = -pw / 2 + 28; gx < pw / 2; gx += 32) {
            ctx.beginPath(); ctx.moveTo(gx, -ph / 2); ctx.lineTo(gx, ph / 2); ctx.stroke();
          }
          for (var gy = -ph / 2 + 28; gy < ph / 2; gy += 32) {
            ctx.beginPath(); ctx.moveTo(-pw / 2, gy); ctx.lineTo(pw / 2, gy); ctx.stroke();
          }
          ctx.strokeStyle = "#000000";
          ctx.lineWidth = 3;
          ctx.strokeRect(-pw / 2, -ph / 2, pw, ph);
          var artSz = Math.min(pw - 36, ph - 52);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(photo, -artSz / 2, -artSz / 2, artSz, artSz);
          ctx.imageSmoothingEnabled = true;
        } else {
          var tr = pw / ph;
          var sr = photo.naturalWidth / photo.naturalHeight;
          var sx0 = 0, sy0 = 0, sw0 = photo.naturalWidth, sh0 = photo.naturalHeight;
          if (sr > tr) { sw0 = sh0 * tr; sx0 = (photo.naturalWidth - sw0) / 2; }
          else { sh0 = sw0 / tr; sy0 = (photo.naturalHeight - sh0) / 2; }
          ctx.drawImage(photo, sx0, sy0, sw0, sh0, -pw / 2, -ph / 2, pw, ph);
        }
      }
      ctx.fillStyle = "#000000";
      ctx.font = '700 22px "PurrPixel", monospace';
      ctx.textAlign = "left";
      ctx.fillText("№0" + (10 + (data.motif.length * 7) % 85) + " · " + data.motif, -pw / 2 + 4, ph / 2 + 28);
      // Pink tape on top of polaroid
      ctx.fillStyle = pal.acc;
      ctx.fillRect(-90, -ph / 2 - 34, 180, 38);
      ctx.lineWidth = 4;
      ctx.strokeRect(-90, -ph / 2 - 34, 180, 38);
      // Collectible approval stamp on bottom-right corner of polaroid
      ctx.save();
      ctx.translate(pw / 2 - 78, ph / 2 - 34);
      ctx.rotate(-0.16);
      ctx.fillStyle = "#000000";
      ctx.fillRect(-108, -26, 216, 52);
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 4;
      ctx.strokeRect(-108, -26, 216, 52);
      ctx.fillStyle = pal.hi;
      ctx.font = '700 17px "PurrPixel", monospace';
      ctx.textAlign = "center";
      ctx.fillText("★ PURRMEOW OK ★", 0, 6);
      ctx.restore();
      ctx.restore();

      // 5. Big Prophecy Title
      var infoY = py + ph + 92;
      ctx.fillStyle = pal.ink;
      ctx.font = '700 26px "PurrPixel", monospace';
      ctx.textAlign = "center";
      var customName = ticketNameInput ? ticketNameInput.value.trim() : "";
      var headingText = customName ? ("ПРОРОЧЕСТВО ДЛЯ " + customName.toUpperCase() + ":") : "ТЕБЕ ВЫПАЛО НАБИТЬ:";
      ctx.fillText(headingText, W / 2, infoY);

      ctx.fillStyle = pal.title;
      var motifUpper = data.motif.toUpperCase();
      var titleSize = motifUpper.length > 14 ? 76 : 92;
      ctx.font = '400 ' + titleSize + 'px "PurrThorn", Impact, sans-serif';
      ctx.fillText(motifUpper, W / 2, infoY + 94);

      // 5b. Atmospheric prophecy vibe line
      var VIBE_LINES = [
        "знак свыше — пора бить! ★",
        "заживёт идеально и без суеты ♡",
        "100% мрачная нежнятина ☾",
        "мастер одобряет этот выбор ★",
        "редкий дроп · судьба не ошибается ✦",
        "будет смотреться как родная ♡"
      ];
      var vibeHash = (data.motif.length * 17 + data.place.label.length * 31) % VIBE_LINES.length;
      ctx.fillStyle = pal.acc;
      ctx.font = '700 22px "PurrPixel", monospace';
      ctx.textAlign = "center";
      ctx.fillText("✦ " + VIBE_LINES[vibeHash] + " ✦", W / 2, infoY + 132);

      // 6. Spec pills (Zone + Size)
      var boxY = infoY + 158;
      var boxW = (tw - 140) / 2;
      var boxes = [
        { k: "ЗОНА", v: data.place.label.toUpperCase(), bg: pal.hi, fg: pal.hiInk },
        { k: "РАЗМЕР", v: data.size.label.toUpperCase(), bg: pal.acc, fg: pal.accInk }
      ];
      boxes.forEach(function (b, i) {
        var bx = tx + 54 + i * (boxW + 32);
        ctx.fillStyle = "#000000";
        ctx.fillRect(bx + 8, boxY + 8, boxW, 118);
        ctx.fillStyle = b.bg;
        ctx.fillRect(bx, boxY, boxW, 118);
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#000000";
        ctx.strokeRect(bx, boxY, boxW, 118);
        ctx.fillStyle = b.fg;
        ctx.font = '700 22px "PurrPixel", monospace';
        ctx.textAlign = "center";
        ctx.fillText(b.k, bx + boxW / 2, boxY + 42);
        ctx.font = '400 44px "PurrThorn", Impact, sans-serif';
        ctx.fillText(b.v, bx + boxW / 2, boxY + 96);
      });

      // 7. Perforated tear line + semicircular ticket punchouts
      var tearY = ty + th - 260;
      ctx.save();
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 5;
      ctx.setLineDash([16, 14]);
      ctx.beginPath();
      ctx.moveTo(tx + 36, tearY);
      ctx.lineTo(tx + tw - 36, tearY);
      ctx.stroke();
      ctx.restore();

      [tx, tx + tw].forEach(function (nx) {
        ctx.fillStyle = pal.bg;
        ctx.beginPath();
        ctx.arc(nx, tearY, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 8;
        ctx.strokeStyle = "#000000";
        ctx.stroke();
      });

      // 8. Stub bottom: Saratov date + club code + pixel barcode
      var sParts = getSaratovParts();
      var codeLabel = foundSecrets.club ? ("ПРОПУСК " + getClubCode()) : "ЗАПИСЬ @SAPPYVAMP";
      ctx.fillStyle = pal.ink;
      ctx.font = '700 24px "PurrPixel", monospace';
      ctx.textAlign = "left";
      ctx.fillText("САРАТОВ · " + sParts.dateStr, tx + 54, tearY + 62);
      ctx.textAlign = "right";
      ctx.fillText(codeLabel, tx + tw - 54, tearY + 62);

      // Pixel barcode
      var bcX = tx + 54, bcY = tearY + 92, bcW = tw - 108, bcH = 88;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(bcX, bcY, bcW, bcH);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#000000";
      ctx.strokeRect(bcX, bcY, bcW, bcH);
      var seedStr = data.motif + data.place.label + sParts.dateStr;
      var curX = bcX + 18;
      var ci = 0;
      ctx.fillStyle = "#000000";
      while (curX < bcX + bcW - 22) {
        var code = seedStr.charCodeAt(ci % seedStr.length) + ci * 13;
        var barW = 4 + (code % 4) * 3;
        var gapW = 4 + ((code >> 2) % 3) * 3;
        if (curX + barW < bcX + bcW - 18) ctx.fillRect(curX, bcY + 12, barW, bcH - 24);
        curX += barW + gapW;
        ci++;
      }

      // 9. Bottom footer URL
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, H - 84, W, 84);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(0, H - 90, W, 6);
      ctx.fillStyle = "#ffffff";
      ctx.font = '400 42px "PurrThorn", Impact, sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("PURRPURRMEW.SPACE  ·  @PURRPURRMEW", W / 2, H - 26);
    };

    var drawWhenReady = function () { loadTicketImage(imgSrc, render); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawWhenReady);
    else drawWhenReady();
  }

  function syncTicketThemeButtons() {
    ticketThemeBtns.forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-ticket-theme") === ticketTheme);
    });
  }

  if (ticketBtn && ticketWin) {
    ticketBtn.addEventListener("click", function () {
      var curSkin = document.documentElement.getAttribute("data-skin") || "green";
      ticketTheme = TICKET_PALETTES[curSkin] ? curSkin : "green";
      syncTicketThemeButtons();
      drawProphecyTicket();
      if (ticketShareBtn) {
        ticketShareBtn.hidden = !(navigator.share && navigator.canShare);
      }
      playSfx("open");
      openDialogClean(ticketWin, ticketClose);
    });
  }
  if (ticketClose && ticketWin) ticketClose.addEventListener("click", function () { playSfx("click"); ticketWin.close(); });

  ticketThemeBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      ticketTheme = b.getAttribute("data-ticket-theme") || "green";
      syncTicketThemeButtons();
      drawProphecyTicket();
      playSfx("click");
    });
  });

  if (ticketNameInput) {
    ticketNameInput.addEventListener("input", function () {
      drawProphecyTicket();
    });
  }
  ticketArtBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      ticketArtMode = b.getAttribute("data-ticket-art") || "pixel";
      ticketArtBtns.forEach(function (x) {
        x.classList.toggle("is-active", x === b);
      });
      drawProphecyTicket();
      playSfx("click");
    });
  });

  if (ticketRerollBtn) {
    ticketRerollBtn.addEventListener("click", function () {
      var m = pickRand(R_MOTIFS);
      var p = pickRand(R_PLACES);
      var s = pickRand(R_SIZES);
      lastRoll = { motif: m, place: p, size: s };
      if (reelMotifEl) reelMotifEl.textContent = m;
      if (reelPlaceEl) reelPlaceEl.textContent = p.label;
      if (reelSizeEl) reelSizeEl.textContent = s.label;
      syncReelArt(m, true);
      if (rouletteNoteEl) rouletteNoteEl.textContent = "выпало: " + m + " · " + p.label + " · " + s.label + " ★";
      if (rouletteApplyBtn) rouletteApplyBtn.hidden = false;
      drawProphecyTicket();
      playSfx("win");
      hitSecret("roulette");
    });
  }

  if (ticketDlBtn && ticketCanvas) {
    ticketDlBtn.addEventListener("click", function () {
      try {
        var url = ticketCanvas.toDataURL("image/png");
        var a = document.createElement("a");
        a.href = url;
        a.download = "purrmeow-bilet-9x16.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        playSfx("win");
        toast("билет 9:16 сохранён в purrmeow-bilet-9x16.png ★");
      } catch (err) {
        toast("экспорт доступен при запуске через сервер (npm run dev / сайт)");
      }
    });
  }

  if (ticketShareBtn && ticketCanvas) {
    ticketShareBtn.addEventListener("click", function () {
      if (!ticketCanvas.toBlob || !navigator.share) return;
      ticketCanvas.toBlob(function (blob) {
        if (!blob) return;
        var file = new File([blob], "purrmeow-bilet.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({
            files: [file],
            title: "Пророчество purrmeow tattoos",
            text: "Смотри, какая тату мне выпала на purrpurrmew.space ★"
          }).catch(function () {});
        } else {
          if (ticketDlBtn) ticketDlBtn.click();
        }
      }, "image/png");
    });
  }

  if (ticketBookBtn) {
    ticketBookBtn.addEventListener("click", function () {
      var data = currentTicketData();
      if (ticketWin && ticketWin.open) ticketWin.close();
      bState.place = data.place.label;
      bState.size = data.size.full;
      selectBuilderPill("place", data.place.pill);
      selectBuilderPill("size", data.size.full);
      jumpToBuilderWith("билет-пророчество: " + data.motif, "придумаем вместе", "билет перенесён в сообщение для @sappyvamp ★");
    });
  }

/* ========================================================================
     v16: Приветственный путеводитель (#welcome-win) и чек-лист
          противопоказаний с интерактивной кошкой (#panel-contra)
     ======================================================================== */

  function openMemoTabByName(tabKey) {
    var targetTab = document.querySelector('[data-memo-tab="' + tabKey + '"]');
    if (targetTab) targetTab.click();
  }

  /* ---------- 1. Приветственное окно (#welcome-win) ---------- */
  var welcomeWin = document.getElementById("welcome-win");
  var welcomeBtn = document.getElementById("welcome-btn");
  var welcomeClose = document.getElementById("welcome-close");
  var welcomeStart = document.getElementById("welcome-start");
  var welcomeToContra = document.getElementById("welcome-to-contra");
  var WELCOME_KEY = "purrmeow-welcomed";

  bindDialogBackdropClose(welcomeWin);

  function markWelcomed() {
    try { localStorage.setItem(WELCOME_KEY, "1"); } catch (e) {}
  }

  function closeWelcome() {
    markWelcomed();
    if (welcomeWin && welcomeWin.open) welcomeWin.close();
  }

  if (welcomeWin) {
    welcomeWin.addEventListener("close", markWelcomed);
    if (welcomeBtn) {
      welcomeBtn.addEventListener("click", function () {
        playSfx("open");
        openDialogClean(welcomeWin, welcomeStart || welcomeClose);
      });
    }
    if (welcomeClose) welcomeClose.addEventListener("click", function () { playSfx("click"); closeWelcome(); });
    if (welcomeStart) welcomeStart.addEventListener("click", function () { playSfx("win"); closeWelcome(); });

    Array.prototype.slice.call(welcomeWin.querySelectorAll("[data-welcome-go]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var sel = btn.getAttribute("data-welcome-go");
        var tab = btn.getAttribute("data-welcome-tab");
        playSfx("click");
        closeWelcome();
        if (tab) openMemoTabByName(tab);
        var el = sel ? document.querySelector(sel) : null;
        if (el) el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      });
    });

    if (welcomeToContra) {
      welcomeToContra.addEventListener("click", function () {
        playSfx("click");
        closeWelcome();
        openMemoTabByName("contra");
        var el = document.getElementById("pamyatka");
        if (el) el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      });
    }

    var alreadyWelcomed = false;
    try { alreadyWelcomed = localStorage.getItem(WELCOME_KEY) === "1"; } catch (e) {}
    if (!alreadyWelcomed && !window.location.hash) {
      setTimeout(function () {
        if (!welcomeWin.open && !document.querySelector("dialog[open]")) {
          openDialogClean(welcomeWin, welcomeStart || welcomeClose);
        }
      }, 450);
    }
  }

  /* ---------- 2. Чек-лист противопоказаний с кошкой (#contra-box) ---------- */
  var contraBox = document.getElementById("contra-box");
  var contraCat = document.getElementById("contra-cat");
  var contraImg = document.getElementById("contra-img");
  var contraBadge = document.getElementById("contra-badge");
  var contraMsg = document.getElementById("contra-msg");
  var contraCheckBtn = document.getElementById("contra-check");
  var contraResetBtn = document.getElementById("contra-reset");

  if (contraBox) {
    var CONTRA_GIFS = {
      ok: "images/stickers/contra-ok.gif",
      warn: "images/stickers/contra-warn.gif",
      stop: "images/stickers/contra-stop.gif"
    };
    Object.keys(CONTRA_GIFS).forEach(function (k) {
      var pre = new Image();
      pre.src = CONTRA_GIFS[k];
    });

    var contraInputs = Array.prototype.slice.call(contraBox.querySelectorAll("input[data-contra]"));

    function setContraGif(state) {
      if (!contraImg) return;
      var src = CONTRA_GIFS[state];
      if (contraImg.getAttribute("src") !== src) contraImg.setAttribute("src", src);
    }

    function updateContraCat(announce) {
      var tempCount = 0;
      var hardCount = 0;
      contraInputs.forEach(function (inp) {
        var row = inp.closest(".contra__item");
        if (row) row.classList.toggle("is-checked", inp.checked);
        if (!inp.checked) return;
        if (inp.getAttribute("data-contra") === "hard") hardCount++;
        else tempCount++;
      });

      if (contraCat) {
        contraCat.classList.remove("is-ok", "is-warn", "is-stop", "is-hop");
        if (hardCount > 0) contraCat.classList.add("is-stop");
        else if (tempCount > 0) contraCat.classList.add("is-warn");
        else contraCat.classList.add("is-ok");
      }

      if (hardCount > 0) {
        setContraGif("stop");
        if (contraBadge) contraBadge.textContent = "⚠ СТОП · СНАЧАЛА К ВРАЧУ";
        if (contraMsg) contraMsg.textContent = "Котик переживает: с этим пунктом рисковать нельзя — обязательно проконсультируйся с врачом перед сеансом.";
        if (contraCheckBtn) contraCheckBtn.textContent = "обсудить с мастером →";
        if (announce) playSfx("click");
      } else if (tempCount > 0) {
        setContraGif("warn");
        if (contraBadge) contraBadge.textContent = "☾ ПАУЗА · ДАВАЙ ПЕРЕНЕСЁМ";
        if (contraMsg) contraMsg.textContent = "Ничего страшного! Сначала спокойно восстановись, а дату сеанса подберём чуть позже — здоровье важнее ♡";
        if (contraCheckBtn) contraCheckBtn.textContent = "подобрать дату позже →";
        if (announce) playSfx("click");
      } else {
        setContraGif("ok");
        if (contraBadge) contraBadge.textContent = "♡ МУРРР · КОТИК ОДОБРЯЕТ ★";
        if (contraMsg) contraMsg.textContent = "Противопоказаний нет — котик доволен, кожа готова к сеансу! Можно смело записываться.";
        if (contraCheckBtn) contraCheckBtn.textContent = "всё чисто → записаться ♡";
        if (announce) {
          playSfx("meow");
          if (contraCat) {
            contraCat.classList.add("is-hop");
            setTimeout(function () { contraCat.classList.remove("is-hop"); }, 220);
          }
        }
      }
    }

    contraInputs.forEach(function (inp) {
      inp.addEventListener("change", function () { updateContraCat(true); });
    });

    if (contraResetBtn) {
      contraResetBtn.addEventListener("click", function () {
        contraInputs.forEach(function (inp) { inp.checked = false; });
        updateContraCat(true);
        toast("чек-лист сброшен ★");
      });
    }

    if (contraCheckBtn) {
      contraCheckBtn.addEventListener("click", function () {
        var hasAny = contraInputs.some(function (i) { return i.checked; });
        if (!hasAny) {
          sparkleBurst();
          jumpToBuilderWith("чек-лист противопоказаний пройден: всё чисто", null, "котик доволен ♡ можно отправлять сообщение в @sappyvamp!");
        } else {
          jumpToBuilderWith("есть вопрос по противопоказаниям / переносу даты", null, "перешли к записи — опиши ситуацию мастеру, всё решим спокойно ♡");
        }
      });
    }

    updateContraCat(false);
  }
})();
