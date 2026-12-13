/* Конструктор пиксель-эскизов и примерочная (#kalka).
   Тяжёлый модуль: грузится отдельным чанком, когда секция подходит к экрану
   или когда карта тела просит показать макет. Всё состояние редактора живёт
   в замыкании initKalka, наружу ничего не торчит. */

export function initKalka(deps) {
  const toast = deps.toast;
  const playSfx = deps.playSfx;
  const jumpToBuilderWith = deps.jumpToBuilderWith;
  const setBuilderPlace = deps.setBuilderPlace;
  const onSecret = deps.onSecret;
  const pickRand = deps.pickRand;
  const sparkleBurst = deps.sparkleBurst;
  const otherDialogs = ["lightbox", "club-win", "moodboard-win", "secrets-win", "ticket-win", "welcome-win"]
    .map(function (id) { return document.getElementById(id); });
  function isOtherDialogOpen() {
    for (var i = 0; i < otherDialogs.length; i++) {
      if (otherDialogs[i] && otherDialogs[i].open) return true;
    }
    return false;
  }
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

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
      onSecret("kalka");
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
            onSecret("kalka");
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
      onSecret("kalka");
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
        onSecret("kalka");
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
      if (isOtherDialogOpen()) return;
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
        setBuilderPlace(bgMeta.pill);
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
}
