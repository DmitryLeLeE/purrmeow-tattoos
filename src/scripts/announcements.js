/* ==========================================================================
   Доска объявлений purrmeow tattoos.
   --------------------------------------------------------------------------
   Как добавить объявление: допишите объект в массив ANNOUNCEMENTS.
     date   — дата публикации, YYYY-MM-DD (обязательно)
     until  — до какой даты объявление действует, YYYY-MM-DD (необязательно:
              без until объявление считается актуальным, пока archive !== true)
     archive— true, если объявление заведомо устарело
     type   — короткая метка: «скидка», «окошка», «розыгрыш», «поиск модели»…
     tone   — цвет бумажки: 'pink' | 'yellow' | 'paper'
     title, text — заголовок и текст
     link, linkLabel — куда ведёт объявление
   Просроченные (until в прошлом) автоматически уезжают в «архив» и не
   показываются как действующие.
   ========================================================================== */
(function () {
  "use strict";

  var ANNOUNCEMENTS = [
    {
      date: "2026-11-29",
      until: "2026-12-31",
      type: "скидка",
      tone: "pink",
      order: 1,
      title: "−10% по субботам и воскресеньям",
      text: "В декабре каждую субботу и воскресенье — скидка 10% на татуировки любого размера. Окошки разлетаются, так что лучше не откладывать.",
      link: "https://t.me/purrpurrmew/60",
      linkLabel: "пост с условиями",
      source: "канал, 29.11.2026"
    },
    {
      date: "2026-12-01",
      until: "2026-12-31",
      type: "окошка",
      tone: "yellow",
      order: 2,
      title: "Свободные даты на декабрь",
      text: "Свободные окошки открываются в личке — иногда внезапно. Напишите, и я скажу, что есть на этот месяц, и подберём день под вас.",
      link: "https://t.me/sappyvamp",
      linkLabel: "спросить в Telegram",
      source: "личка мастера"
    },
    {
      date: "2026-12-01",
      until: "2027-01-15",
      type: "свежак",
      tone: "paper",
      title: "Зубки: свежие и зажившие",
      text: "Новая работа на костляво-агрессивном: как выглядит сразу после сеанса и как села после заживления. Смотрите оба кадра.",
      link: "https://t.me/purrpurrmew/63",
      linkLabel: "смотреть работу",
      source: "канал, 01.12.2026"
    },
    {
      date: "2026-07-08",
      archive: true,
      type: "поиск модели",
      tone: "paper",
      title: "Искала модель на мрачную нежнятину",
      text: "Крылья и звёзды, расположение любое, модельная цена. Набор закрыт — спасибо всем, кто откликнулся.",
      link: "https://t.me/purrpurrmew/42",
      linkLabel: "тот самый пост",
      source: "канал, 08.07.2026"
    },
    {
      date: "2026-07-10",
      archive: true,
      type: "розыгрыш",
      tone: "pink",
      title: "Розыгрыш трёх татуировок завершён",
      text: "Разыграли три приза среди 13 участников. Победители — в посте. Новые розыгрыши будут в канале, не пропустите.",
      link: "https://t.me/purrpurrmew/39",
      linkLabel: "итоги розыгрыша",
      source: "канал, 10.07.2026"
    }
  ];

  var board = document.getElementById("board-notes");
  var archiveBox = document.getElementById("board-archive");
  var dateEl = document.getElementById("board-date");
  if (!board || !archiveBox) return;

  var MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля",
    "августа", "сентября", "октября", "ноября", "декабря"];

  function parseDate(value) {
    var parts = String(value).split("-");
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function fmt(value) {
    var d = parseDate(value);
    return String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + d.getFullYear();
  }

  function fmtLong(value) {
    var d = parseDate(value);
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }

  function isActual(item, today) {
    if (item.archive === true) return false;
    if (!item.until) return true;
    return parseDate(item.until) >= today;
  }

  function makeNote(item, archived) {
    var el = document.createElement("article");
    el.className = "note";
    var tone = item.tone || "paper";
    if (tone !== "paper") el.classList.add("note--" + tone);
    if (archived) el.classList.add("note--archive");
    el.style.setProperty("--r", (item.rotate != null ? item.rotate : (archived ? 0.9 : -1.4)) + "deg");

    var badge = document.createElement("span");
    badge.className = "note__badge";
    badge.textContent = archived ? "архив" : "актуально";
    el.appendChild(badge);

    var type = document.createElement("span");
    type.className = "note__type";
    type.textContent = item.type || "новость";
    el.appendChild(type);

    var title = document.createElement("h3");
    title.className = "note__title";
    title.textContent = item.title;
    el.appendChild(title);

    var text = document.createElement("p");
    text.className = "note__text";
    text.textContent = item.text;
    el.appendChild(text);

    var link = document.createElement("a");
    link.className = "note__link";
    link.href = item.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = (item.linkLabel || "открыть в Telegram") + " →";
    el.appendChild(link);

    var date = document.createElement("p");
    date.className = "note__date";
    date.textContent = item.source + (archived ? " · уже не действует" : "");
    el.appendChild(date);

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

  actual.sort(function (a, b) {
    var order = (a.order || 10) - (b.order || 10);
    return order !== 0 ? order : parseDate(b.date) - parseDate(a.date);
  });
  archived.sort(function (a, b) { return parseDate(b.date) - parseDate(a.date); });

  board.textContent = "";
  if (actual.length === 0) {
    var empty = document.createElement("p");
    empty.className = "note__text";
    empty.style.gridColumn = "1 / -1";
    empty.style.textAlign = "center";
    empty.textContent = "Сейчас новых объявлений нет — но они появляются внезапно. Свежее всегда в Telegram-канале.";
    board.appendChild(empty);
  } else {
    actual.forEach(function (item, index) {
      if (item.rotate == null) item.rotate = [-1.6, 1.2, -0.6, 1.8][index % 4];
      board.appendChild(makeNote(item, false));
    });
  }

  archiveBox.textContent = "";
  archived.forEach(function (item, index) {
    if (item.rotate == null) item.rotate = [1, -1.2, 0.7][index % 3];
    archiveBox.appendChild(makeNote(item, true));
  });

  var latest = ANNOUNCEMENTS.reduce(function (max, item) {
    return item.date > max ? item.date : max;
  }, "0000-00-00");
  if (dateEl) dateEl.textContent = fmt(latest);
})();
