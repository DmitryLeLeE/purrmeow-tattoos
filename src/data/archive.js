/* ==========================================================================
   Архив purrmeow tattoos — единственный источник материалов сайта.

   Каждая запись описывает реальную публикацию из канала https://t.me/purrpurrmew.
   Ничего не выдумано: дата, номер поста и подпись сверены с публикацией.

   Поля записи:
     id        — уникальный ключ записи (латиница, без пробелов)
     post      — номер публикации в канале
     date      — дата публикации, ISO (YYYY-MM-DD)
     kind      — work (готовая работа) | sketch (эскиз) | mockup (примерка)
                 | process (процесс, рабочий кадр) | insert (вставка: цитата,
                 заметка, вырезка, блок объявлений)
     status    — fresh (свежая) | healed (зажившая) | пусто
     caption   — подпись на сайте; текст подписи, а не цитаты автора
     quote     — дословная строка из публикации, если она выводится на сайте
     img       — { base, w, h }: путь без суффикса; рядом лежит -sm версия
     alt       — описание для незрячих, по фактическому содержимому кадра
     sizes     — атрибут sizes для srcset
     frame     — mat (паспарту) | line (тонкая рамка) | bare (без рамки)
     cls       — классы раскладки: поворот, ширина, отступ, выравнивание
     zone/col  — где стоит запись: top | bottom | old, колонка a | b | c

   Как добавить материал:
     1. положите картинку в public/images/<папка>/ и её -sm версию;
     2. добавьте запись в ITEMS нужной зоны и колонки (или в SHEETS для эскизов);
     3. соберите сайт — разметка, счётчики и лайтбокс обновятся сами.
   ========================================================================== */

export const CHANNEL = "https://t.me/purrpurrmew";
export const BOOKING = "https://t.me/sappyvamp";

/* ------------------------------ открытие -------------------------------- */
export const HERO = {
  id: "hero-moth", post: 33, date: "2026-06-20", kind: "work", status: "healed",
  caption: "мотылёк и цветы",
  img: { base: "images/tattoos/moth-roses", w: 600, h: 800 },
  alt: "Большая татуировка мотылька и цветов на бедре",
  sizes: "(max-width: 900px) 92vw, 470px",
  frame: "mat", cls: "rot-a opening__photo", zone: "hero", col: "a",
  priority: true
};

/* ---------------------------- галерея: свежее ---------------------------- */
const TOP = [
  {
    id: "teeth-fresh", post: 63, date: "2026-12-01", kind: "work", status: "fresh",
    caption: "зубки — сразу после сеанса",
    img: { base: "images/tattoos/teeth-fresh", w: 600, h: 800 },
    alt: "Свежая татуировка вампирских зубов, кожа ещё красная",
    sizes: "(max-width: 760px) 92vw, 43vw",
    frame: "mat", cls: "rot-b w-full", zone: "top", col: "a"
  },
  {
    id: "sun-moon", post: 18, date: "2026-04-02", kind: "work", status: "healed",
    caption: "парные солнце и луна",
    img: { base: "images/tattoos/sun-moon", w: 600, h: 800 },
    alt: "Парные татуировки солнца и луны на запястьях",
    sizes: "(max-width: 760px) 96vw, 43vw",
    frame: "bare", cls: "mt-m w-full", zone: "top", col: "a"
  },
  {
    id: "quote-teeth", kind: "insert", insert: "quote", zone: "top", col: "a",
    cls: "mt-s w-88",
    quote: "сегодня на костляво-агрессвном",
    post: 63, date: "2026-12-01"
  },

  {
    id: "heart-fresh", post: 61, date: "2026-11-29", kind: "work", status: "fresh",
    caption: "сердечко на плече, свежее", captionKind: "mono",
    img: { base: "images/tattoos/heart-fresh", w: 757, h: 800 },
    alt: "Свежая татуировка сердечка на плече, кожа покраснела",
    sizes: "(max-width: 760px) 44vw, 28vw",
    frame: "line", cls: "rot-c w-full", zone: "top", col: "b"
  },
  {
    id: "stars-cat", post: 49, date: "2026-07-16", kind: "work", status: "healed",
    caption: "звёзды и котик", captionKind: "cap-sm",
    img: { base: "images/tattoos/stars-cat", w: 600, h: 800 },
    alt: "Татуировка: звёзды, крестики и маленький котик",
    sizes: "(max-width: 760px) 44vw, 21vw",
    frame: "bare", cls: "rot-d mt-m w-76 shift-r", zone: "top", col: "b"
  },
  {
    id: "heart-closeup", post: 61, date: "2026-11-29", kind: "work", status: "fresh",
    img: { base: "images/tattoos/heart-closeup", w: 600, h: 800 },
    alt: "Свежая татуировка сердечка на плече, крупный план",
    sizes: "(max-width: 760px) 34vw, 16vw",
    frame: "line", cls: "rot-e mt-m w-58 to-right", zone: "top", col: "b"
  },
  {
    id: "thorn-heart", post: 50, date: "2026-07-18", kind: "work", status: "healed",
    caption: "терновое сердце, зажившее",
    img: { base: "images/tattoos/thorn-heart", w: 600, h: 800 },
    alt: "Зажившая татуировка тернового сердца на ноге",
    sizes: "(max-width: 760px) 52vw, 28vw",
    frame: "mat", cls: "rot-g mt-m w-full", zone: "top", col: "b"
  },
  {
    id: "quote-healed", kind: "insert", insert: "quote", zone: "top", col: "b",
    cls: "mt-m w-full",
    quote: "поймала заживчика",
    post: 50, date: "2026-07-18"
  },

  {
    id: "samurai", post: 25, date: "2026-05-22", kind: "work", status: "healed",
    caption: "для папы — первая татуировка в его жизни", captionKind: "cap-sm",
    img: { base: "images/tattoos/samurai", w: 600, h: 800 },
    alt: "Татуировка в японском стиле: фигура под зонтом",
    sizes: "(max-width: 760px) 92vw, 28vw",
    frame: "mat", cls: "rot-h w-full", zone: "top", col: "c"
  },
  {
    id: "cut-eye", kind: "insert", insert: "cutout", zone: "top", col: "c",
    cls: "cutout--eye mt-l w-54 to-right",
    img: { base: "images/cut/eye", w: 298, h: 232 }
  },
  {
    id: "bunny", post: 20, date: "2026-05-05", kind: "work", status: "healed",
    caption: "зайка на коленке",
    img: { base: "images/tattoos/bunny", w: 723, h: 800 },
    alt: "Татуировка зайки с цветами на ноге",
    sizes: "(max-width: 760px) 44vw, 22vw",
    frame: "line", cls: "rot-f mt-m w-76", zone: "top", col: "c"
  }
];

/* ------------------------- галерея: вторая часть ------------------------- */
const BOTTOM = [
  {
    id: "teeth-healed", post: 63, date: "2026-12-01", kind: "work", status: "healed",
    caption: "зубки, зажившие",
    img: { base: "images/tattoos/teeth-healed", w: 544, h: 800 },
    alt: "Зажившая татуировка вампирских зубов",
    sizes: "(max-width: 760px) 52vw, 28vw",
    frame: "mat", cls: "rot-k w-full", zone: "bottom", col: "a"
  },
  {
    id: "thorn-dima", post: 31, date: "2026-06-14", kind: "work", status: "healed",
    img: { base: "images/tattoos/thorn-dima", w: 600, h: 800 },
    alt: "Татуировка тернового сердца",
    sizes: "(max-width: 760px) 34vw, 22vw",
    frame: "bare", cls: "rot-l mt-m w-70", zone: "bottom", col: "a"
  },

  {
    id: "heart-vika", post: 35, date: "2026-06-28", kind: "work", status: "healed",
    caption: "сердечко из тонких линий", captionKind: "mono",
    img: { base: "images/tattoos/heart-vika", w: 600, h: 800 },
    alt: "Татуировка сердечка из тонких линий на ноге",
    sizes: "(max-width: 760px) 30vw, 19vw",
    frame: "bare", cls: "rot-i mt-m w-62 shift-r", zone: "bottom", col: "b"
  },
  {
    id: "butterfly", post: 26, date: "2026-06-02", kind: "work", status: "healed",
    caption: "бабочка на руке", captionKind: "cap-sm",
    img: { base: "images/tattoos/butterfly", w: 600, h: 800 },
    alt: "Татуировка бабочки на руке",
    sizes: "(max-width: 760px) 30vw, 17vw",
    frame: "line", cls: "rot-j mt-s w-56 shift-r", zone: "bottom", col: "b"
  },
  {
    id: "thorn-branch", post: 24, date: "2026-05-18", kind: "work", status: "healed",
    caption: "колючая ветка", captionKind: "mono",
    img: { base: "images/tattoos/thorn-branch", w: 646, h: 800 },
    alt: "Татуировка колючей ветки",
    sizes: "(max-width: 760px) 34vw, 20vw",
    frame: "line", cls: "rot-n mt-m w-74", zone: "bottom", col: "b"
  },

  { id: "board", kind: "insert", insert: "announcements", zone: "bottom", col: "c", cls: "w-full" },
  {
    id: "cyber-cat", post: 22, date: "2026-05-13", kind: "work", status: "healed",
    caption: "кибер-котик", captionKind: "cap-sm",
    img: { base: "images/tattoos/cyber-cat", w: 600, h: 800 },
    alt: "Татуировка кибер-котика",
    sizes: "(max-width: 760px) 34vw, 18vw",
    frame: "mat", cls: "rot-m mt-m w-64 to-right", zone: "bottom", col: "c"
  },
  {
    id: "cut-heart", kind: "insert", insert: "cutout", zone: "bottom", col: "c",
    cls: "cutout--heart mt-l w-44 shift-r",
    img: { base: "images/cut/heart-spikes", w: 197, h: 200 }
  }
];

/* ------------------------------- архив ---------------------------------- */
const OLD = [
  {
    id: "lotus", post: 8, date: "2025-09-28", kind: "work", status: "healed",
    caption: "лотос",
    img: { base: "images/tattoos/lotus", w: 549, h: 800 },
    alt: "Татуировка лотоса с символом ом и сердечком на ноге",
    sizes: "(max-width: 760px) 92vw, 41vw",
    frame: "mat", cls: "w-full", zone: "old", col: "a"
  },
  {
    id: "horror", post: 16, date: "2026-03-15", kind: "work", status: "healed",
    caption: "страшилка",
    img: { base: "images/tattoos/horror", w: 600, h: 800 },
    alt: "Татуировка худой вытянутой фигуры в готическом стиле на плече",
    sizes: "(max-width: 760px) 52vw, 24vw",
    frame: "bare", cls: "rot-i mt-m w-58", zone: "old", col: "a"
  },
  {
    id: "stencil-bunny", post: 20, date: "2026-05-05", kind: "process",
    caption: "трафарет зайки на столе", captionKind: "cap-sm", tag: "процесс",
    img: { base: "images/fragments/stencil-bunny", w: 600, h: 800 },
    alt: "Рабочий стол: салфетки, машинка и бумажный трафарет зайки",
    sizes: "(max-width: 760px) 40vw, 16vw",
    frame: "bare", cls: "rot-n mt-m w-46 to-right", zone: "old", col: "a"
  },

  {
    id: "band-guy", post: 14, date: "2026-01-18", kind: "work", status: "healed",
    caption: "чувак из группы",
    img: { base: "images/tattoos/band-guy", w: 600, h: 800 },
    alt: "Татуировка рисованного человечка в очках с высунутым языком на предплечье",
    sizes: "(max-width: 760px) 52vw, 30vw",
    frame: "line", cls: "rot-k w-full", zone: "old", col: "b"
  },
  {
    id: "band-guy-2", post: 14, date: "2026-01-18", kind: "work", status: "healed",
    caption: "он же, ближе", captionKind: "cap-sm",
    img: { base: "images/tattoos/band-guy-2", w: 600, h: 800 },
    alt: "Тот же рисунок на предплечье, снятый ближе",
    sizes: "(max-width: 760px) 44vw, 18vw",
    frame: "bare", cls: "rot-i mt-s w-56 shift-r", zone: "old", col: "b"
  },
  {
    id: "work-hands", post: 6, date: "2025-09-26", kind: "process",
    caption: "за работой", tag: "процесс",
    img: { base: "images/fragments/work-hands", w: 599, h: 800 },
    alt: "Руки в чёрных перчатках с тату-машинкой над затянутой плёнкой ногой",
    sizes: "(max-width: 760px) 44vw, 16vw",
    frame: "bare", cls: "rot-e mt-m w-48", zone: "old", col: "b"
  },

  {
    id: "note-mockups", kind: "insert", insert: "note", zone: "old", col: "c",
    cls: "note-mock",
    text: "примерки — рисунки, наложенные на фото. это не татуировки."
  },
  {
    id: "mock-chest", post: 42, date: "2026-07-08", kind: "mockup",
    caption: "на груди", captionKind: "cap-sm", tag: "примерка",
    img: { base: "images/mockups/mock-chest", w: 590, h: 800 },
    alt: "Чёрно-белое фото: крылья и звезда, наложенные на грудь",
    sizes: "(max-width: 760px) 44vw, 20vw",
    frame: "line", cls: "rot-c mt-m w-78", zone: "old", col: "c"
  },
  {
    id: "mock-back", post: 42, date: "2026-07-08", kind: "mockup",
    caption: "на спине", captionKind: "cap-sm", tag: "примерка",
    img: { base: "images/mockups/mock-back", w: 566, h: 800 },
    alt: "Чёрно-белое фото: крылья и звезда, наложенные на спину",
    sizes: "(max-width: 760px) 44vw, 20vw",
    frame: "line", cls: "rot-f mt-s w-78 to-right", zone: "old", col: "c"
  },
  {
    id: "mock-belly", post: 42, date: "2026-07-08", kind: "mockup",
    caption: "на животе", captionKind: "cap-sm", tag: "примерка",
    img: { base: "images/mockups/mock-belly", w: 580, h: 800 },
    alt: "Чёрно-белое фото: крылья и звезда, наложенные на живот",
    sizes: "(max-width: 760px) 44vw, 20vw",
    frame: "line", cls: "rot-h mt-s w-78", zone: "old", col: "c"
  },
  {
    id: "scissors", post: 12, date: "2025-11-17", kind: "work", status: "healed",
    caption: "ножницы",
    img: { base: "images/tattoos/scissors", w: 588, h: 800 },
    alt: "Татуировка ножниц с бантом на предплечье",
    sizes: "(max-width: 760px) 44vw, 18vw",
    frame: "bare", cls: "rot-j mt-m w-64 shift-r", zone: "old", col: "b"
  }
];

/* ------------------------------- эскизы --------------------------------- */
export const SHEETS = [
  {
    id: "sheet-pink", post: 57, date: "2026-09-30", kind: "sketch",
    name: "эскизы с розовыми элементами",
    img: { base: "images/sketches/sketch-pink", w: 499, h: 800 },
    alt: "Лист эскизов: череп с розовыми крыльями, паук, кинжал и звёзды",
    cls: "s1", sizes: "(max-width: 760px) 46vw, 210px"
  },
  {
    id: "sheet-more", post: 57, date: "2026-09-30", kind: "sketch",
    name: "верёвка, мышь, клоун",
    img: { base: "images/sketches/sketch-more", w: 499, h: 800 },
    alt: "Лист эскизов: верёвка, летучая мышь со звездой, крест, паук-лилия, рука и клоун с сердцем",
    cls: "s6", sizes: "(max-width: 760px) 46vw, 190px"
  },
  {
    id: "sheet-stars", post: 51, date: "2026-07-21", kind: "sketch",
    name: "звёзды, глаз, сердце в шипах",
    img: { base: "images/sketches/sketch-stars", w: 566, h: 800 },
    alt: "Лист эскизов: глаз, звёзды, терновое сердце, паутинка",
    cls: "s2", sizes: "(max-width: 760px) 46vw, 172px"
  },
  {
    id: "sheet-legs", post: 51, date: "2026-07-21", kind: "mockup",
    name: "узор на ногах",
    img: { base: "images/sketches/ornament-legs", w: 566, h: 800 },
    alt: "Эскиз узора, наложенный на фото ног",
    cls: "s4", sizes: "(max-width: 760px) 44vw, 158px"
  },
  {
    id: "sheet-neck", post: 51, date: "2026-07-21", kind: "mockup",
    name: "звёзды на шее и плечах",
    img: { base: "images/sketches/stars-neck", w: 566, h: 800 },
    alt: "Эскиз звёзд и линий, наложенный на фото шеи и плеч",
    cls: "s5", sizes: "(max-width: 760px) 44vw, 158px"
  },
  {
    id: "sheet-set", post: 27, date: "2026-06-07", kind: "sketch",
    name: "мотыльки и цветы",
    img: { base: "images/sketches/sketch-set", w: 800, h: 594 },
    alt: "Лист эскизов: мотыльки, цветы, летучие мыши",
    cls: "s3", sizes: "(max-width: 760px) 88vw, 270px"
  }
];

/* ------------------------- сборка по зонам ------------------------------ */
function byZone(zone) {
  const lists = { top: TOP, bottom: BOTTOM, old: OLD };
  const src = lists[zone] || [];
  const cols = { a: [], b: [], c: [] };
  for (const item of src) {
    const col = item.col || "a";
    if (!cols[col]) cols[col] = [];
    cols[col].push({ ...item, zone });
  }
  return cols;
}

export const ZONES = {
  top: byZone("top"),
  bottom: byZone("bottom"),
  old: byZone("old")
};

export const ALL = [HERO, ...TOP, ...BOTTOM, ...OLD];

export const counts = () => {
  const works = ALL.filter((i) => i.kind === "work");
  const sketches = SHEETS.filter((s) => s.kind === "sketch");
  const mockups = [...ALL.filter((i) => i.kind === "mockup"), ...SHEETS.filter((s) => s.kind === "mockup")];
  return { works: works.length, sketches: sketches.length, mockups: mockups.length };
};
