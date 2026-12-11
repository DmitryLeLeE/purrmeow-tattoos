/* ==========================================================================
   Объявления purrmeow tattoos.
   --------------------------------------------------------------------------
   Как добавить объявление: допишите объект в массив ANNOUNCEMENTS.
     date   — дата публикации, YYYY-MM-DD (обязательно)
     until  — до какой даты объявление действует, YYYY-MM-DD (необязательно:
              без until объявление считается актуальным, пока archive !== true)
     archive— true, если объявление заведомо устарело
     promo  — true, если объявление нужно подсветить биркой на первом экране
     title  — короткий заголовок
     text   — текст объявления
     link, linkLabel — куда ведёт ссылка
   Просроченные (until в прошлом) автоматически уезжают в «архив»,
   а бирка в первом экране автоматически скрывается, когда акций нет.
   ========================================================================== */
(function () {
  "use strict";

  var ANNOUNCEMENTS = [
    {
      date: "2026-11-29",
      until: "2026-12-31",
      promo: true,
      title: "скидка −10% в декабре",
      text: "Каждую субботу и воскресенье декабря — скидка 10% на татуировки любого размера.",
      link: "https://t.me/purrpurrmew/60",
      linkLabel: "пост с условиями",
      source: "канал, 29.11.2026"
    },
    {
      date: "2026-12-01",
      until: "2027-01-15",
      title: "зубки — свежие и зажившие",
      text: "Как выглядит сразу после сеанса и как зажило. Оба кадра в посте.",
      link: "https://t.me/purrpurrmew/63",
      linkLabel: "смотреть работу",
      source: "канал, 01.12.2026"
    },
    {
      date: "2026-07-08",
      archive: true,
      title: "искала модель на мрачную нежнятину",
      text: "Крылья и звёзды, расположение любое, фиксированная цена 4500 ₽.",
      link: "https://t.me/purrpurrmew/42",
      linkLabel: "тот самый пост",
      source: "канал, 08.07.2026"
    },
    {
      date: "2026-07-10",
      archive: true,
      title: "розыгрыш татуировок завершён",
      text: "Три призовых места среди 13 участников — итоги в посте.",
      link: "https://t.me/purrpurrmew/39",
      linkLabel: "итоги розыгрыша",
      source: "канал, 10.07.2026"
    }
  ];

  var list = document.getElementById("board-current");
  var archiveBox = document.getElementById("board-past");
  if (!list || !archiveBox) return;

  function parseDate(value) {
    var parts = String(value).split("-");
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function isActual(item, today) {
    if (item.archive === true) return false;
    if (!item.until) return true;
    return parseDate(item.until) >= today;
  }

  function makeItem(item) {
    var el = document.createElement("article");
    el.className = "ann";

    var title = document.createElement("span");
    title.className = "ann__title";
    title.textContent = item.title;
    el.appendChild(title);

    var text = document.createElement("p");
    text.className = "ann__text";
    text.textContent = item.text;
    el.appendChild(text);

    var meta = document.createElement("p");
    meta.className = "ann__meta";
    meta.textContent = item.source + " · ";

    var link = document.createElement("a");
    link.href = item.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = (item.linkLabel || "открыть в Telegram") + " →";
    meta.appendChild(link);

    el.appendChild(meta);
    return el;
  }

  var today = new Date();
  today.setHours(0, 0, 0, 0);

  var actual = [];
  var archived = [];
  ANNOUNCEMENTS.forEach(function (item) {
    if (isActual(item, today)) actual.push(item);
    else archived.push(item);
  });

  actual.sort(function (a, b) { return parseDate(b.date) - parseDate(a.date); });
  archived.sort(function (a, b) { return parseDate(b.date) - parseDate(a.date); });

  list.textContent = "";
  if (actual.length === 0) {
    var empty = document.createElement("p");
    empty.className = "ann__text";
    empty.textContent = "сейчас новых объявлений нет.";
    list.appendChild(empty);
  } else {
    actual.forEach(function (item) { list.appendChild(makeItem(item)); });
  }

  archiveBox.textContent = "";
  archived.forEach(function (item) { archiveBox.appendChild(makeItem(item)); });

  /* ---------- авто-бирка актуальной акции на первом экране ---------- */
  var promoBadge = document.getElementById("promo-badge");
  var promoText = document.getElementById("promo-badge-text");
  if (promoBadge && promoText && actual.length > 0) {
    var featured = null;
    for (var i = 0; i < actual.length; i++) {
      if (actual[i].promo === true) { featured = actual[i]; break; }
    }
    if (!featured) featured = actual[0];
    promoText.textContent = featured.title;
    promoBadge.hidden = false;
    promoBadge.addEventListener("click", function () {
      var notepadWin = document.getElementById("notepad-win");
      var notepadMin = document.getElementById("notepad-min");
      if (notepadWin && notepadWin.classList.contains("is-collapsed")) {
        notepadWin.classList.remove("is-collapsed");
        if (notepadMin) {
          notepadMin.textContent = "[свернуть]";
          notepadMin.setAttribute("aria-expanded", "true");
        }
      }
    });
  }
})();
