/* ==========================================================================
   purrmeow tattoos — материалы сайта.

   Одна запись = один настоящий кадр из канала https://t.me/purrpurrmew.
   Всё проверено по публикации: номер поста, дата, что на кадре, состояние.

   Поля записи:
     id       — ключ
     post     — номер публикации
     date     — дата публикации, ISO
     kind     — work | sketch | mockup | process
     status   — fresh (свежее) | healed (зажившее) | пусто
     caption  — короткая подпись на сайте (не цитата)
     note     — уточнение под подписью, если есть что уточнить
     img      — { base, w, h }: путь без суффикса, рядом лежит -sm версия
     alt      — описание кадра для незрячих, по факту
     w, m     — ширина кадра на большом экране и на телефоне, %

   Композиция страницы — в FLOW: первый экран, ряды кадров, фразы, листы,
   запись, объявления. Чтобы добавить материал: положить картинку и её -sm
   в public/images/, дописать запись и поставить её в FLOW. Разметку соберёт
   сборка, отдельно руками ничего верстать не нужно.
   ========================================================================== */

export const CHANNEL = "https://t.me/purrpurrmew";
export const BOOKING = "https://t.me/sappyvamp";

/* ------------------------------- работы --------------------------------- */
export const WORKS = [
  {
    id: "teeth-fresh", post: 63, date: "2026-12-01", kind: "work", status: "fresh",
    caption: "зубки", note: "сразу после сеанса",
    img: { base: "images/tattoos/teeth-fresh", w: 600, h: 800 },
    alt: "Свежая татуировка вампирских зубов на ноге, кожа ещё красная и блестит",
    zone: "нога", tags: ["готика", "крупное", "нога", "свежее"]
  },
  {
    id: "teeth-healed", post: 63, date: "2026-12-01", kind: "work", status: "healed",
    caption: "те же зубки", note: "зажили",
    img: { base: "images/tattoos/teeth-healed", w: 544, h: 800 },
    alt: "Та же татуировка зубов зажившая, линии чёрные и спокойные",
    zone: "нога", tags: ["готика", "крупное", "нога", "зажившее"]
  },
  {
    id: "band-guy", post: 14, date: "2026-01-18", kind: "work", status: "healed",
    caption: "чувак из группы", note: "кадр первый",
    img: { base: "images/tattoos/band-guy", w: 600, h: 800 },
    alt: "Татуировка рисованного человечка в очках с высунутым языком на предплечье",
    zone: "рука", tags: ["графика", "рука", "зажившее"]
  },
  {
    id: "band-guy-2", post: 14, date: "2026-01-18", kind: "work", status: "healed",
    caption: "он же", note: "кадр второй",
    img: { base: "images/tattoos/band-guy-2", w: 600, h: 800 },
    alt: "Тот же рисунок на предплечье, снятый ближе и с другой стороны",
    zone: "рука", tags: ["графика", "рука", "зажившее"]
  },
  {
    id: "composition", post: 34, date: "2026-06-22", kind: "work", status: "healed",
    caption: "большая композиция", note: "кости, мотыльки, надписи",
    img: { base: "images/tattoos/composition", w: 600, h: 800 },
    alt: "Крупная композиция татуировок на ноге: кости, мотыльки, надписи и крест",
    zone: "нога", tags: ["готика", "мотыльки", "крупное", "нога"]
  },
  {
    id: "thorn-heart", post: 50, date: "2026-07-18", kind: "work", status: "healed",
    caption: "терновое сердце", note: "зажившее",
    img: { base: "images/tattoos/thorn-heart", w: 600, h: 800 },
    alt: "Зажившая татуировка тернового сердца на ноге",
    zone: "", tags: ["сердца", "шипы", "зажившее"]
  },
  {
    id: "heart-fresh", post: 61, date: "2026-11-29", kind: "work", status: "fresh",
    caption: "сердечко", note: "на плече, свежее",
    img: { base: "images/tattoos/heart-fresh", w: 757, h: 800 },
    alt: "Свежая татуировка сердечка на плече, кожа покраснела",
    zone: "плечо", tags: ["сердца", "плечо", "свежее"]
  },
  {
    id: "heart-closeup", post: 61, date: "2026-11-29", kind: "work", status: "fresh",
    caption: "оно же", note: "ближе",
    img: { base: "images/tattoos/heart-closeup", w: 600, h: 800 },
    alt: "Свежая татуировка сердечка на плече, крупный план",
    zone: "плечо", tags: ["сердца", "плечо", "свежее"]
  },
  {
    id: "stars-cat", post: 49, date: "2026-07-16", kind: "work", status: "healed",
    caption: "звёзды и котик",
    img: { base: "images/tattoos/stars-cat", w: 600, h: 800 },
    alt: "Татуировка: звёзды, крестики и маленький котик на руке",
    zone: "рука", tags: ["котики", "звёзды", "тонкие линии", "рука"]
  },
  {
    id: "butterfly", post: 26, date: "2026-06-02", kind: "work", status: "healed",
    caption: "бабочка",
    img: { base: "images/tattoos/butterfly", w: 600, h: 800 },
    alt: "Татуировка бабочки на руке",
    zone: "рука", tags: ["мотыльки", "тонкие линии", "рука"]
  },
  {
    id: "seraphim", post: 56, date: "", kind: "work", status: "fresh",
    caption: "серафим", note: "на голени",
    img: { base: "images/tattoos/seraphim", w: 600, h: 800 },
    alt: "Татуировка шестикрылого серафима с глазами на крыльях на голени",
    zone: "нога", tags: ["готика", "графика", "крупное", "нога", "свежее"]
  },
  {
    id: "cyber-cat", post: 22, date: "2026-05-13", kind: "work", status: "healed",
    caption: "кибер-котик",
    img: { base: "images/tattoos/cyber-cat", w: 600, h: 800 },
    alt: "Татуировка кибер-котика с шипами на руке",
    zone: "рука", tags: ["котики", "шипы", "рука"]
  },
  {
    id: "moth-roses", post: 33, date: "2026-06-20", kind: "work", status: "healed",
    caption: "мотылёк и цветы",
    img: { base: "images/tattoos/moth-roses", w: 600, h: 800 },
    alt: "Большая татуировка мотылька и цветов на бедре",
    zone: "нога", tags: ["мотыльки", "крупное", "нога"]
  },
  {
    id: "sun-moon", post: 18, date: "2026-04-02", kind: "work", status: "healed",
    caption: "парные солнце и луна", note: "две руки, две подружки",
    img: { base: "images/tattoos/sun-moon", w: 600, h: 800 },
    alt: "Парные татуировки солнца и луны на двух запястьях",
    zone: "рука", tags: ["звёзды", "тонкие линии", "рука"]
  },
  {
    id: "bunny", post: 20, date: "2026-05-05", kind: "work", status: "healed",
    caption: "зайка", note: "на коленке",
    img: { base: "images/tattoos/bunny", w: 723, h: 800 },
    alt: "Татуировка зайки с цветами на ноге",
    zone: "нога", tags: ["графика", "крупное", "нога"]
  },
  {
    id: "samurai", post: 25, date: "2026-05-22", kind: "work", status: "healed",
    caption: "для папы", note: "первая татуировка в его жизни",
    img: { base: "images/tattoos/samurai", w: 600, h: 800 },
    alt: "Татуировка фигуры под зонтом в японском стиле",
    zone: "нога", tags: ["графика", "крупное", "нога", "зажившее"]
  },
  {
    id: "lotus", post: 8, date: "2025-09-28", kind: "work", status: "healed",
    caption: "лотос", note: "с ом и сердечком",
    img: { base: "images/tattoos/lotus", w: 549, h: 800 },
    alt: "Татуировка лотоса с символом ом и сердечком на ноге",
    zone: "нога", tags: ["сердца", "тонкие линии", "нога"]
  },
  {
    id: "horror", post: 16, date: "2026-03-15", kind: "work", status: "healed",
    caption: "страшилка",
    img: { base: "images/tattoos/horror", w: 600, h: 800 },
    alt: "Татуировка худой вытянутой фигуры в готическом стиле на плече",
    zone: "плечо", tags: ["готика", "графика", "плечо"]
  },
  {
    id: "scissors", post: 12, date: "2025-11-17", kind: "work", status: "healed",
    caption: "ножницы",
    img: { base: "images/tattoos/scissors", w: 588, h: 800 },
    alt: "Татуировка ножниц с бантом на предплечье",
    zone: "рука", tags: ["графика", "тонкие линии", "рука"]
  },
  {
    id: "thorn-dima", post: 31, date: "2026-06-14", kind: "work", status: "healed",
    caption: "терновое сердце", note: "второе",
    img: { base: "images/tattoos/thorn-dima", w: 600, h: 800 },
    alt: "Татуировка тернового сердца с колючками",
    zone: "нога", tags: ["сердца", "шипы", "нога", "зажившее"]
  },
  {
    id: "heart-vika", post: 35, date: "2026-06-28", kind: "work", status: "healed",
    caption: "сердечко из тонких линий", note: "уютный сеанс",
    img: { base: "images/tattoos/heart-vika", w: 600, h: 800 },
    alt: "Татуировка сердечка из тонких линий на ноге",
    zone: "нога", tags: ["сердца", "тонкие линии", "нога"]
  },
  {
    id: "chest-strangers", post: null, date: "", kind: "work", status: "fresh",
    caption: "how strange", note: "надпись на груди",
    img: { base: "images/tattoos/chest-strangers", w: 600, h: 800 },
    alt: "Свежая татуировка-надпись «HOW STRANGE THAT WE ARE NOW STRANGERS» на груди",
    zone: "грудь", tags: ["графика", "тонкие линии", "грудь", "свежее"]
  },
  {
    id: "belly-fool", post: null, date: "", kind: "work", status: "fresh",
    caption: "the fool", note: "карта Таро на животе и рёбрах",
    img: { base: "images/tattoos/belly-fool", w: 600, h: 800 },
    alt: "Татуировка карты Таро «THE FOOL» в тонком контуре на животе и рёбрах",
    zone: "живот", tags: ["графика", "тонкие линии", "крупное", "живот", "свежее"]
  },
  /* процесс и примерки — не готовые работы */
  {
    id: "stencil-bunny", post: 20, date: "2026-05-05", kind: "process", status: "",
    caption: "трафарет зайки", note: "стол перед сеансом",
    img: { base: "images/fragments/stencil-bunny", w: 600, h: 800 },
    alt: "Рабочий стол: салфетки, машинка и бумажный трафарет зайки",
    zone: "", tags: ["процесс", "графика"]
  },
  {
    id: "work-hands", post: 6, date: "2025-09-26", kind: "process", status: "",
    caption: "за работой", note: "меня сфоткали",
    img: { base: "images/fragments/work-hands", w: 599, h: 800 },
    alt: "Руки в чёрных перчатках с тату-машинкой над ногой, затянутой плёнкой",
    zone: "нога", tags: ["процесс", "нога"]
  },
  {
    id: "mock-chest", post: 42, date: "2026-07-08", kind: "mockup", status: "",
    caption: "примерка на груди", note: "это не татуировка",
    img: { base: "images/mockups/mock-chest", w: 590, h: 800 },
    alt: "Чёрно-белое фото, на которое наложены крылья и звезда: примерка",
    zone: "грудь", tags: ["примерки", "грудь", "звёзды", "готика"]
  },
  {
    id: "mock-back", post: 42, date: "2026-07-08", kind: "mockup", status: "",
    caption: "примерка на спине", note: "это не татуировка",
    img: { base: "images/mockups/mock-back", w: 566, h: 800 },
    alt: "Чёрно-белое фото спины с наложенными крыльями и звездой: примерка",
    zone: "спина", tags: ["примерки", "спина", "звёзды", "готика"]
  },
  {
    id: "mock-belly", post: 42, date: "2026-07-08", kind: "mockup", status: "",
    caption: "примерка на животе", note: "это не татуировка",
    img: { base: "images/mockups/mock-belly", w: 580, h: 800 },
    alt: "Чёрно-белое фото с наложенными крыльями и звездой: примерка",
    zone: "живот", tags: ["примерки", "живот", "звёзды", "готика"]
  }
];

/* ------------------------------- эскизы --------------------------------- */
export const SHEETS = [
  {
    id: "sheet-set", post: 27, date: "2026-06-07", kind: "sketch",
    name: "мотыльки и цветы", format: "лист",
    img: { base: "images/sketches/sketch-set", w: 800, h: 594 },
    alt: "Лист эскизов: мотыльки, цветы, летучие мыши",
    zone: "", tags: ["эскизы", "мотыльки", "готика"]
  },
  {
    id: "sheet-stars", post: 51, date: "2026-07-21", kind: "sketch",
    name: "звёзды, глаз, сердце", format: "лист",
    img: { base: "images/sketches/sketch-stars", w: 566, h: 800 },
    alt: "Лист эскизов: глаз, звёзды, терновое сердце, паутинка",
    zone: "", tags: ["эскизы", "звёзды", "сердца", "шипы"]
  },
  {
    id: "sheet-pink", post: 57, date: "2026-09-30", kind: "sketch",
    name: "розовое", format: "лист",
    img: { base: "images/sketches/sketch-pink", w: 499, h: 800 },
    alt: "Лист эскизов: череп с розовыми крыльями, паук, кинжал и звёзды",
    zone: "", tags: ["эскизы", "готика", "звёзды"]
  },
  {
    id: "sheet-more", post: 57, date: "2026-09-30", kind: "sketch",
    name: "верёвка, мышь, клоун", format: "лист",
    img: { base: "images/sketches/sketch-more", w: 499, h: 800 },
    alt: "Лист эскизов: верёвка, летучая мышь, крест, паук-лилия, рука и клоун",
    zone: "", tags: ["эскизы", "готика", "графика"]
  },
  {
    id: "sheet-legs", post: 51, date: "2026-07-21", kind: "mockup",
    name: "узор на ногах", format: "примерка",
    img: { base: "images/sketches/ornament-legs", w: 566, h: 800 },
    alt: "Эскиз узора, наложенный на фото ног",
    zone: "нога", tags: ["эскизы", "примерки", "нога", "тонкие линии"]
  },
  {
    id: "sheet-neck", post: 51, date: "2026-07-21", kind: "mockup",
    name: "звёзды на шее", format: "примерка",
    img: { base: "images/sketches/stars-neck", w: 566, h: 800 },
    alt: "Эскиз звёзд и линий, наложенный на фото шеи и плеч",
    zone: "шея", tags: ["эскизы", "примерки", "шея", "звёзды"]
  }
];

/* ------------------------------- цитаты --------------------------------- */
/* только дословные фразы автора из канала, без имён клиентов */
export const QUOTES = [
  { id: "q-food", post: 34, date: "2026-06-22", text: "приходите на татуировки, я работаю за еду и похвалу" },
  { id: "q-healed", post: 50, date: "2026-07-18", text: "поймала заживчика" },
  { id: "q-bony", post: 63, date: "2026-12-01", text: "сегодня на костляво-агрессвном" },
  { id: "q-sheets", post: 27, date: "2026-06-07", text: "вкатываюсь к вам с новым сетом эскизов" },
    { id: "q-calm", post: 60, date: "2026-11-29", text: "простите, пропала из интернета, созерцала............" }
];

/* ------------------------------ композиция ------------------------------ */
/* Страница не имеет одной общей ширины и одной колонки: каждый блок занимает
   своё место на экране. Кадр задаётся не «процентами от контейнера», а
   координатами в собственной сетке группы:

     c — колонка, с которой начинается кадр (1..cols)
     s — сколько колонок занимает
     r — строка группы
     y — вертикальный сдвиг в vw: положительный опускает кадр, отрицательный
         поднимает его к предыдущей строке

   Разные группы используют разное число колонок (12, 16, 24) и разные поля,
   поэтому их левые и правые края не совпадают.

   Типы блоков:
     hero   — первый экран: надпись, кадр, фраза автора и ссылка
     group  — самостоятельная композиционная группа кадров
     single — один кадр вне групп
     quote  — дословная фраза автора: band | wide | right | left
     sheets — листы эскизов и примерки
     door   — запись и настоящие счётчики
     board  — объявления
*/
export const FLOW = [
  { type: "hero", work: "teeth-fresh" },

  { type: "group", cols: 24, pad: 0, items: [
    { id: "band-guy", c: 1, s: 10, r: 1, y: 0 },
    { id: "band-guy-2", c: 13, s: 5, r: 1, y: 5 },
    { id: "composition", c: 19, s: 6, r: 1, y: 0 }
  ] },

  { type: "group", cols: 24, pad: 4, items: [
    { id: "stars-cat", c: 1, s: 6, r: 1, y: 0 },
    { id: "butterfly", c: 8, s: 9, r: 1, y: 4 },
    { id: "seraphim", c: 18, s: 5, r: 1, y: 0 },
    { id: "cyber-cat", c: 4, s: 5, r: 2, y: -7 }
  ] },

  { type: "quote", id: "q-healed", tone: "right" },

  { type: "single", id: "teeth-healed", c: 6, span: 12, y: 0, micro: "та же татуировка, зажила" },

  { type: "group", cols: 20, pad: 2, items: [
    { id: "heart-fresh", c: 1, s: 6, r: 1, y: 0 },
    { id: "heart-closeup", c: 8, s: 4, r: 1, y: 6 },
    { id: "thorn-heart", c: 13, s: 5, r: 1, y: 0 },
    { id: "thorn-dima", c: 12, s: 4, r: 2, y: -5 }
  ] },

  { type: "quote", id: "q-sheets", tone: "band" },
  { type: "sheets" },

  { type: "group", cols: 24, pad: 3, items: [
    { id: "moth-roses", c: 1, s: 8, r: 1, y: 0 },
    { id: "sun-moon", c: 11, s: 6, r: 1, y: 7 },
    { id: "bunny", c: 18, s: 6, r: 1, y: 0 },
    { id: "stencil-bunny", c: 15, s: 3, r: 2, y: -5 }
  ] },

  { type: "quote", id: "q-bony", tone: "wide" },

  { type: "group", cols: 16, pad: 5, items: [
    { id: "samurai", c: 1, s: 5, r: 1, y: 0 },
    { id: "lotus", c: 7, s: 3, r: 1, y: 8 },
    { id: "horror", c: 11, s: 6, r: 1, y: 0 },
    { id: "scissors", c: 6, s: 4, r: 2, y: -6 }
  ] },

  { type: "group", cols: 24, pad: 0, items: [
    { id: "mock-chest", c: 1, s: 7, r: 1, y: 0 },
    { id: "mock-back", c: 10, s: 6, r: 1, y: 6 },
    { id: "mock-belly", c: 18, s: 6, r: 1, y: 0 }
  ], micro: "это не татуировки, а примерка: рисунок наложен на фото" },

  { type: "group", cols: 24, pad: 4, items: [
    { id: "chest-strangers", c: 2, s: 9, r: 1, y: 0 },
    { id: "belly-fool", c: 13, s: 9, r: 1, y: 6 }
  ] },

  { type: "group", cols: 24, pad: 6, items: [
    { id: "heart-vika", c: 1, s: 8, r: 1, y: 0 },
    { id: "work-hands", c: 11, s: 5, r: 1, y: 9 }
  ] },

  { type: "quote", id: "q-calm", tone: "right" },

  { type: "door" },
  { type: "board" }
];

/* ------------------------------- сводка --------------------------------- */
const ALL = FLOW.flatMap((b) => {
  if (b.type === "hero") return [b.work];
  if (b.type === "single") return [b.id];
  if (b.type === "group") return b.items.map((i) => i.id);
  return [];
});

export const byId = (id) => WORKS.find((w) => w.id === id);
export const quoteById = (id) => QUOTES.find((q) => q.id === id);

export const counts = () => ({
  /* кадров столько, сколько реально показано на странице и в лайтбоксе */
  frames: WORKS.length,
  works: WORKS.filter((w) => w.kind === "work").length,
  fresh: WORKS.filter((w) => w.status === "fresh").length,
  sheets: SHEETS.length,
  sketches: SHEETS.filter((s) => s.kind === "sketch").length,
  mockups: SHEETS.filter((s) => s.kind === "mockup").length
    + WORKS.filter((w) => w.kind === "mockup").length,
  posts: new Set([...WORKS, ...SHEETS].map((x) => x.post).filter(Boolean)).size
});

/* защита от опечаток: каждая запись FLOW должна существовать */
for (const id of ALL) {
  if (!byId(id)) throw new Error(`archive: в FLOW неизвестный id «${id}»`);
}
for (const block of FLOW) {
  if (block.type === "quote" && !quoteById(block.id)) {
    throw new Error(`archive: в FLOW неизвестная цитата «${block.id}»`);
  }
}

/* защита от потери материала: всё, что есть в WORKS, должно стоять в FLOW */
for (const work of WORKS) {
  if (!ALL.includes(work.id)) throw new Error(`archive: кадр «${work.id}» не попал в FLOW`);
}
