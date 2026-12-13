/* Билет-пророчество 9:16 (#ticket-win): рисует вертикальный билет на канвасе,
   переключает темы и пиксель/фото, перебрасывает пророчество и отдаёт PNG.
   Отдельный чанк: грузится по первому клику на «билет-пророчество». */

let api = null;

export function initTicket(deps) {
  const toast = deps.toast;
  const playSfx = deps.playSfx;
  const jumpToBuilderWith = deps.jumpToBuilderWith;
  const bindDialogBackdropClose = deps.bindDialogBackdropClose;
  const openDialogClean = deps.openDialogClean;
  const onSecret = deps.onSecret;
  const R_PLACES = deps.places;
  const R_SIZES = deps.sizes;
  const MOTIF_PIXELS = deps.motifPixels;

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
  /* реле рулетки нужны, только чтобы показать, что выпало, если пророчества ещё нет */
  var reelMotifEl = document.getElementById("reel-motif");
  var reelPlaceEl = document.getElementById("reel-place");
  var reelSizeEl = document.getElementById("reel-size");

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
    var last = deps.getLastRoll();
    if (last) return last;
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
      var sParts = deps.getSaratovParts();
      var codeLabel = deps.secrets.club ? ("ПРОПУСК " + deps.getClubCode()) : "ЗАПИСЬ @SAPPYVAMP";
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

  function openTicket() {
    if (!ticketWin) return;
    var curSkin = document.documentElement.getAttribute("data-skin") || "green";
    ticketTheme = TICKET_PALETTES[curSkin] ? curSkin : "green";
    syncTicketThemeButtons();
    drawProphecyTicket();
    if (ticketShareBtn) {
      ticketShareBtn.hidden = !(navigator.share && navigator.canShare);
    }
    playSfx("open");
    openDialogClean(ticketWin, ticketClose);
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
      deps.reroll();
      drawProphecyTicket();
      playSfx("win");
      onSecret("roulette");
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
      deps.setBuilder(data.place.label, data.place.pill, data.size.full);
      jumpToBuilderWith("билет-пророчество: " + data.motif, "придумаем вместе", "билет перенесён в сообщение для @sappyvamp ★");
    });
  }

  api = { openTicket: openTicket };
}

/* Публичный вход: main.js зовёт его после загрузки чанка. */
export function openTicket() {
  if (api) api.openTicket();
}
