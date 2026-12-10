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
     side     — left | right: к какому краю прижат кадр

   Композиция страницы — в FLOW: открытие, пары, кадры, цитаты, листы, порог.
   Чтобы добавить материал: положить картинку и её -sm в public/images/,
   дописать запись и поставить её в FLOW. Разметку соберёт сборка.
   ========================================================================== */

export const CHANNEL = "https://t.me/purrpurrmew";
export const BOOKING = "https://t.me/sappyvamp";

/* ------------------------------- работы --------------------------------- */
export const WORKS = [
  {
    id: "teeth-fresh", post: 63, date: "2026-12-01", kind: "work", status: "fresh",
    caption: "зубки", note: "сразу после сеанса",
    img: { base: "images/tattoos/teeth-fresh", w: 600, h: 800 },
    alt: "Свежая татуировка вампирских зубов на ноге, кожа ещё красная и блестит"
  },
  {
    id: "teeth-healed", post: 63, date: "2026-12-01", kind: "work", status: "healed",
    caption: "те же зубки", note: "зажили",
    img: { base: "images/tattoos/teeth-healed", w: 544, h: 800 },
    alt: "Та же татуировка зубов зажившая, линии чёрные и спокойные"
  },
  {
    id: "band-guy", post: 14, date: "2026-01-18", kind: "work", status: "healed",
    caption: "чувак из группы", note: "кадр первый",
    img: { base: "images/tattoos/band-guy", w: 600, h: 800 },
    alt: "Татуировка рисованного человечка в очках с высунутым языком на предплечье"
  },
  {
    id: "band-guy-2", post: 14, date: "2026-01-18", kind: "work", status: "healed",
    caption: "он же", note: "кадр второй",
    img: { base: "images/tattoos/band-guy-2", w: 600, h: 800 },
    alt: "Тот же рисунок на предплечье, снятый ближе и с другой стороны"
  },
  {
    id: "composition", post: 34, date: "2026-06-22", kind: "work", status: "healed",
    caption: "большая композиция", note: "кости, мотыльки, надписи",
    img: { base: "images/tattoos/composition", w: 600, h: 800 },
    alt: "Крупная композиция татуировок на ноге: кости, мотыльки, надписи и крест"
  },
  {
    id: "thorn-heart", post: 50, date: "2026-07-18", kind: "work", status: "healed",
    caption: "терновое сердце", note: "зажившее",
    img: { base: "images/tattoos/thorn-heart", w: 600, h: 800 },
    alt: "Зажившая татуировка тернового сердца на ноге"
  },
  {
    id: "heart-fresh", post: 61, date: "2026-11-29", kind: "work", status: "fresh",
    caption: "сердечко", note: "на плече, свежее",
    img: { base: "images/tattoos/heart-fresh", w: 757, h: 800 },
    alt: "Свежая татуировка сердечка на плече, кожа покраснела"
  },
  {
    id: "heart-closeup", post: 61, date: "2026-11-29", kind: "work", status: "fresh",
    caption: "оно же", note: "ближе",
    img: { base: "images/tattoos/heart-closeup", w: 600, h: 800 },
    alt: "Свежая татуировка сердечка на плече, крупный план"
  },
  {
    id: "stars-cat", post: 49, date: "2026-07-16", kind: "work", status: "healed",
    caption: "звёзды и котик",
    img: { base: "images/tattoos/stars-cat", w: 600, h: 800 },
    alt: "Татуировка: звёзды, крестики и маленький котик на руке"
  },
  {
    id: "butterfly", post: 26, date: "2026-06-02", kind: "work", status: "healed",
    caption: "бабочка",
    img: { base: "images/tattoos/butterfly", w: 600, h: 800 },
    alt: "Татуировка бабочки на руке"
  },
  {
    id: "thorn-branch", post: 24, date: "2026-05-18", kind: "work", status: "healed",
    caption: "колючка",
    img: { base: "images/tattoos/thorn-branch", w: 646, h: 800 },
    alt: "Татуировка колючей ветки на ноге"
  },
  {
    id: "cyber-cat", post: 22, date: "2026-05-13", kind: "work", status: "healed",
    caption: "кибер-котик",
    img: { base: "images/tattoos/cyber-cat", w: 600, h: 800 },
    alt: "Татуировка кибер-котика с шипами на руке"
  },
  {
    id: "moth-roses", post: 33, date: "2026-06-20", kind: "work", status: "healed",
    caption: "мотылёк и цветы",
    img: { base: "images/tattoos/moth-roses", w: 600, h: 800 },
    alt: "Большая татуировка мотылька и цветов на бедре"
  },
  {
    id: "sun-moon", post: 18, date: "2026-04-02", kind: "work", status: "healed",
    caption: "парные солнце и луна", note: "две руки, две подружки",
    img: { base: "images/tattoos/sun-moon", w: 600, h: 800 },
    alt: "Парные татуировки солнца и луны на двух запястьях"
  },
  {
    id: "bunny", post: 20, date: "2026-05-05", kind: "work", status: "healed",
    caption: "зайка", note: "на коленке",
    img: { base: "images/tattoos/bunny", w: 723, h: 800 },
    alt: "Татуировка зайки с цветами на ноге"
  },
  {
    id: "samurai", post: 25, date: "2026-05-22", kind: "work", status: "healed",
    caption: "для папы", note: "первая татуировка в его жизни",
    img: { base: "images/tattoos/samurai", w: 600, h: 800 },
    alt: "Татуировка фигуры под зонтом в японском стиле"
  },
  {
    id: "lotus", post: 8, date: "2025-09-28", kind: "work", status: "healed",
    caption: "лотос", note: "с ом и сердечком",
    img: { base: "images/tattoos/lotus", w: 549, h: 800 },
    alt: "Татуировка лотоса с символом ом и сердечком на ноге"
  },
  {
    id: "horror", post: 16, date: "2026-03-15", kind: "work", status: "healed",
    caption: "страшилка",
    img: { base: "images/tattoos/horror", w: 600, h: 800 },
    alt: "Татуировка худой вытянутой фигуры в готическом стиле на плече"
  },
  {
    id: "scissors", post: 12, date: "2025-11-17", kind: "work", status: "healed",
    caption: "ножницы",
    img: { base: "images/tattoos/scissors", w: 588, h: 800 },
    alt: "Татуировка ножниц с бантом на предплечье"
  },
  {
    id: "thorn-dima", post: 31, date: "2026-06-14", kind: "work", status: "healed",
    caption: "терновое сердце", note: "второе",
    img: { base: "images/tattoos/thorn-dima", w: 600, h: 800 },
    alt: "Татуировка тернового сердца с колючками"
  },
  {
    id: "heart-vika", post: 35, date: "2026-06-28", kind: "work", status: "healed",
    caption: "сердечко из тонких линий", note: "уютный сеанс",
    img: { base: "images/tattoos/heart-vika", w: 600, h: 800 },
    alt: "Татуировка сердечка из тонких линий на ноге"
  },
  /* процесс и примерки — не готовые работы */
  {
    id: "stencil-bunny", post: 20, date: "2026-05-05", kind: "process", status: "",
    caption: "трафарет зайки", note: "стол перед сеансом",
    img: { base: "images/fragments/stencil-bunny", w: 600, h: 800 },
    alt: "Рабочий стол: салфетки, машинка и бумажный трафарет зайки"
  },
  {
    id: "work-hands", post: 6, date: "2025-09-26", kind: "process", status: "",
    caption: "за работой", note: "меня сфоткали",
    img: { base: "images/fragments/work-hands", w: 599, h: 800 },
    alt: "Руки в чёрных перчатках с тату-машинкой над ногой, затянутой плёнкой"
  },
  {
    id: "mock-chest", post: 42, date: "2026-07-08", kind: "mockup", status: "",
    caption: "примерка на груди", note: "это не татуировка",
    img: { base: "images/mockups/mock-chest", w: 590, h: 800 },
    alt: "Чёрно-белое фото, на которое наложены крылья и звезда: примерка"
  },
  {
    id: "mock-back", post: 42, date: "2026-07-08", kind: "mockup", status: "",
    caption: "примерка на спине", note: "это не татуировка",
    img: { base: "images/mockups/mock-back", w: 566, h: 800 },
    alt: "Чёрно-белое фото спины с наложенными крыльями и звездой: примерка"
  },
  {
    id: "mock-belly", post: 42, date: "2026-07-08", kind: "mockup", status: "",
    caption: "примерка на животе", note: "это не татуировка",
    img: { base: "images/mockups/mock-belly", w: 580, h: 800 },
    alt: "Чёрно-белое фото с наложенными крыльями и звездой: примерка"
  }
];

/* ------------------------------- эскизы --------------------------------- */
export const SHEETS = [
  {
    id: "sheet-set", post: 27, date: "2026-06-07", kind: "sketch",
    name: "мотыльки и цветы", format: "лист",
    img: { base: "images/sketches/sketch-set", w: 800, h: 594 },
    alt: "Лист эскизов: мотыльки, цветы, летучие мыши"
  },
  {
    id: "sheet-stars", post: 51, date: "2026-07-21", kind: "sketch",
    name: "звёзды, глаз, сердце", format: "лист",
    img: { base: "images/sketches/sketch-stars", w: 566, h: 800 },
    alt: "Лист эскизов: глаз, звёзды, терновое сердце, паутинка"
  },
  {
    id: "sheet-pink", post: 57, date: "2026-09-30", kind: "sketch",
    name: "розовое", format: "лист",
    img: { base: "images/sketches/sketch-pink", w: 499, h: 800 },
    alt: "Лист эскизов: череп с розовыми крыльями, паук, кинжал и звёзды"
  },
  {
    id: "sheet-more", post: 57, date: "2026-09-30", kind: "sketch",
    name: "верёвка, мышь, клоун", format: "лист",
    img: { base: "images/sketches/sketch-more", w: 499, h: 800 },
    alt: "Лист эскизов: верёвка, летучая мышь, крест, паук-лилия, рука и клоун"
  },
  {
    id: "sheet-legs", post: 51, date: "2026-07-21", kind: "mockup",
    name: "узор на ногах", format: "примерка",
    img: { base: "images/sketches/ornament-legs", w: 566, h: 800 },
    alt: "Эскиз узора, наложенный на фото ног"
  },
  {
    id: "sheet-neck", post: 51, date: "2026-07-21", kind: "mockup",
    name: "звёзды на шее", format: "примерка",
    img: { base: "images/sketches/stars-neck", w: 566, h: 800 },
    alt: "Эскиз звёзд и линий, наложенный на фото шеи и плеч"
  }
];

/* ------------------------------- цитаты --------------------------------- */
/* только дословные фразы автора из канала, без имён клиентов */
export const QUOTES = [
  { id: "q-food", post: 34, date: "2026-06-22", text: "приходите на татуировки, я работаю за еду и похвалу" },
  { id: "q-healed", post: 50, date: "2026-07-18", text: "поймала заживчика" },
  { id: "q-bony", post: 63, date: "2026-12-01", text: "сегодня на костляво-агрессвном" },
  { id: "q-sheets", post: 27, date: "2026-06-07", text: "вкатываюсь к вам с новым сетом эскизов" },
  { id: "q-windows", post: 55, date: "2026-08-04", text: "не хочу так много отдыхать, приходите делать татуировки" },
  { id: "q-calm", post: 60, date: "2026-11-29", text: "простите, пропала из интернета, созерцала" }
];

/* ------------------------------ композиция ------------------------------ */
/* порядок страницы: открытие → пары → кадры → цитаты → листы → порог */
export const FLOW = [
  { type: "opening", work: "teeth-fresh" },

  { type: "pair", title: "одна публикация, две съёмки", tie: "пост 14 · 18.01.2026",
    items: [{ id: "band-guy", w: 36, m: 84 }, { id: "band-guy-2", w: 22, m: 56 }] },

  { type: "quote", id: "q-food" },
  { type: "plate", id: "composition", w: 46, m: 96, side: "right" },

  { type: "quote", id: "q-healed" },
  { type: "plate", id: "thorn-heart", w: 32, m: 76, side: "left" },

  { type: "row", items: [
    { id: "stars-cat", w: 16, m: 42 },
    { id: "butterfly", w: 23, m: 54 },
    { id: "thorn-branch", w: 14, m: 36 },
    { id: "cyber-cat", w: 19, m: 46 }
  ] },

  { type: "quote", id: "q-bony", big: true },
  { type: "plate", id: "teeth-healed", w: 34, m: 80, side: "right", vertical: true, note: "те же зубки, что в самом начале" },

  { type: "plate", id: "heart-fresh", w: 30, m: 72, side: "left" },
  { type: "plate", id: "heart-closeup", w: 14, m: 36, side: "right", vertical: true },

  { type: "quote", id: "q-sheets" },
  { type: "sheets" },

  { type: "plate", id: "moth-roses", w: 38, m: 86, side: "right" },

  { type: "row", items: [
    { id: "sun-moon", w: 28, m: 62 },
    { id: "bunny", w: 22, m: 52 },
    { id: "stencil-bunny", w: 12, m: 30 }
  ], note: "зайка и её трафарет — из одной публикации" },

  { type: "plate", id: "samurai", w: 26, m: 66, side: "left" },

  { type: "row", items: [
    { id: "lotus", w: 22, m: 52 },
    { id: "horror", w: 17, m: 44 },
    { id: "scissors", w: 15, m: 40 }
  ], note: "самое старое, что осталось в канале: сентябрь 2025 — март 2026" },

  { type: "row", items: [
    { id: "mock-chest", w: 20, m: 46 },
    { id: "mock-back", w: 20, m: 46 },
    { id: "mock-belly", w: 20, m: 46 }
  ], note: "примерки: рисунок наложен на фото. это не татуировки", tag: "примерка" },

  { type: "row", items: [
    { id: "thorn-dima", w: 26, m: 58 },
    { id: "heart-vika", w: 30, m: 62 },
    { id: "work-hands", w: 18, m: 44 }
  ] },

  { type: "door" }
];

/* ------------------------------- сводка --------------------------------- */
const ALL = FLOW.flatMap((b) => {
  if (b.type === "opening") return [b.work];
  if (b.type === "plate") return [b.id];
  if (b.type === "pair" || b.type === "row") return b.items.map((i) => i.id);
  return [];
});

export const byId = (id) => WORKS.find((w) => w.id === id);

export const counts = () => ({
  works: WORKS.filter((w) => w.kind === "work").length,
  fresh: WORKS.filter((w) => w.status === "fresh").length,
  sheets: SHEETS.length,
  sketches: SHEETS.filter((s) => s.kind === "sketch").length,
  mockups: SHEETS.filter((s) => s.kind === "mockup").length
    + WORKS.filter((w) => w.kind === "mockup").length,
  posts: new Set([...WORKS, ...SHEETS].map((x) => x.post)).size
});

/* защита от опечаток: каждая запись FLOW должна существовать */
for (const id of ALL) {
  if (!byId(id)) throw new Error(`archive: в FLOW неизвестный id «${id}»`);
}
