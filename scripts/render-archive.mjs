/* Сборка страницы из src/data/archive.js на этапе vite build.
   В браузер уходит обычный статический HTML: без рендера на клиенте.

   Разметка нарочно плоская: заголовок, картинка, подпись, полоса. Но блоки
   не выровнены по одной колонке — у каждого свои координаты и свои поля,
   поэтому страница не выглядит собранной в один контейнер. */

import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CHANNEL, BOOKING, WORKS, SHEETS, QUOTES, FLOW, byId, quoteById, counts
} from "../src/data/archive.js";

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), "..", "public");

const esc = (s) => String(s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const dot = (iso) => { const [y, m, d] = iso.split("-"); return `${d}.${m}.${y}`; };

const STATE = { fresh: "свежее", healed: "зажившее" };
const KIND = { work: "работа", sketch: "эскиз", mockup: "примерка", process: "процесс" };

function stateOf(item) {
  return STATE[item.status] || KIND[item.kind] || "";
}

function plural(n, forms) {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return forms[0];
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return forms[1];
  return forms[2];
}
const countLabel = (n, one, few, many) => `${n} ${plural(n, [one, few, many])}`;

/* ---------- проверка картинок: всё, что подписано в данных, лежит на диске ---- */
function checkFiles(base, where) {
  for (const suffix of [".webp", "-sm.webp"]) {
    if (!existsSync(join(PUBLIC, `${base}${suffix}`))) {
      throw new Error(`archive: у «${where}» нет файла public/${base}${suffix}`);
    }
  }
}
for (const item of [...WORKS, ...SHEETS]) checkFiles(item.img.base, item.id);

/* ------------------------------- кадр ---------------------------------- */
function imgTag(item, sizes, lazy = true) {
  const { base, w, h } = item.img;
  const srcset = `${base}-sm.webp 420w, ${base}.webp ${w}w`;
  return `<img src="${base}.webp" width="${w}" height="${h}" srcset="${srcset}" sizes="${sizes}"` +
    ` alt="${esc(item.alt)}"${lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"'}>`;
}

function place(opt) {
  const vars = [];
  if (opt.c) vars.push(`--c:${opt.c}`);
  if (opt.s) vars.push(`--s:${opt.s}`);
  if (opt.r) vars.push(`--r:${opt.r}`);
  if (opt.y) vars.push(`--y:${opt.y}`);
  return vars.length ? ` style="${vars.join(";")}"` : "";
}

/** Кадр: кнопка лайтбокса и ничего больше. Подпись живёт в просмотрщике,
    на странице её нет — как на исходной домашней странице. */
function shotHTML(item, opt = {}) {
  const size = opt.s ? `${Math.round(opt.s / (opt.cols || 24) * 100)}vw` : "50vw";
  const label = item.caption || item.alt;
  return `<figure class="shot"${place(opt)}` +
    ` data-caption="${esc(item.caption)}" data-link="${CHANNEL}/${item.post}"` +
    ` data-post="${item.post}" data-date="${dot(item.date)}"` +
    ` data-kind="${item.kind}" data-status="${item.status || ""}"` +
    ` data-state="${esc(stateOf(item))}">` +
    `<button class="shot__btn" type="button" aria-label="открыть кадр крупно: ${esc(label)}` +
    `${item.note ? ", " + esc(item.note) : ""}, ${esc(stateOf(item))}, ${dot(item.date)}, пост ${item.post}">` +
    imgTag(item, `(max-width: 760px) ${opt.m || 90}vw, ${size}`, !opt.eager) +
    `</button>` +
    `</figure>`;
}

/* ------------------------------- блоки --------------------------------- */
function heroHTML(work, quote) {
  return `<section class="hero">
  <h2 class="hero__title">Помогите мне<br>заполнить<br>вашу кожу<br>татуировками!</h2>
  ${shotHTML(work, { eager: true, m: 74 })}
  <div class="hero__say">
    <p class="hero__quote">«${soft(quote.text)}»</p>
    <p class="hero__go"><a href="#zapis">записаться в телеграме&nbsp;→</a></p>
  </div>
</section>`;
}

/** В цитатах оставляем браузеру точку переноса после дефиса: иначе длинное
    слово вроде «костляво-агрессвном» вылезает за поля на узком экране. */
const soft = (text) => esc(text).replace(/-/g, "-<wbr>");

function quoteHTML(block) {
  const q = quoteById(block.id);
  return `<section class="say say--${block.tone}">` +
    `<p class="say__text">«${soft(q.text)}»</p>` +
    `</section>`;
}

function groupHTML(block) {
  const items = block.items.map((it) => shotHTML(byId(it.id), {
    c: it.c, s: it.s, r: it.r, y: it.y, cols: block.cols,
    m: it.s ? Math.max(30, Math.round(it.s / block.cols * 130)) : 80
  })).join("\n");
  return `<section class="g c${block.cols} p${block.pad}">
${items}
</section>` +
    (block.micro ? `\n<p class="micro" style="--mx:${block.pad + 2}">${esc(block.micro)}</p>` : "");
}

function singleHTML(block) {
  const item = byId(block.id);
  return `<section class="one">
${shotHTML(item, { c: block.c, s: block.span, r: 1, cols: 24, m: 96 })}
</section>` +
    (block.micro ? `\n<p class="micro" style="--mx:${Math.round(block.c / 24 * 100)}">${esc(block.micro)}</p>` : "");
}

/* Раскладка стены эскизов: чистые листы крупнее, примерки мельче — размер
   задаёт сам материал, а не общая сетка. Порядок совпадает с SHEETS. */
const SHEET_PLACEMENT = [
  { c: 1, s: 9, r: 1, y: 0 },
  { c: 12, s: 5, r: 1, y: 4 },
  { c: 19, s: 5, r: 1, y: 1 },
  { c: 3, s: 4, r: 2, y: -4 },
  { c: 8, s: 7, r: 2, y: 3 },
  { c: 17, s: 5, r: 2, y: -2 }
];

function sheetsHTML() {
  const cards = SHEETS.map((s, i) => {
    const { base, w, h } = s.img;
    const p = SHEET_PLACEMENT[i] || { c: 1, s: 6, r: i + 1, y: 0 };
    const size = Math.round(p.s / 24 * 100);
    return `<a class="sheet"${place(p)} href="${CHANNEL}/${s.post}" target="_blank" rel="noopener noreferrer"` +
      ` data-post="${s.post}">` +
      `<img src="${base}.webp" width="${w}" height="${h}"` +
      ` srcset="${base}-sm.webp 420w, ${base}.webp ${w}w"` +
      ` sizes="(max-width: 760px) 60vw, ${size}vw" alt="${esc(s.alt)}" loading="lazy" decoding="async">` +
      `</a>`;
  }).join("\n");
  return `<section class="sheets">
  <h2 class="sheets__title">эскизы</h2>
  <div class="wall">
${cards}
  </div>
</section>`;
}

function digits(value, width = 4) {
  const padded = String(value).padStart(width, "0");
  return `<span class="count__digits" aria-hidden="true">` +
    padded.split("").map((d) => `<span class="count__d">${d}</span>`).join("") +
    `</span><span class="sr-only">${value}</span>`;
}

function doorHTML() {
  const k = counts();
  return `<section class="door" id="zapis">
  <p class="door__k">запись</p>
  <p class="door__cta"><a class="btn" href="${BOOKING}" target="_blank" rel="noopener noreferrer">Написать мне!</a></p>
  <div class="count">
    <p class="count__title">сейчас в канале</p>
    <ul class="count__row">
      <li><span class="count__k">кадров</span>${digits(k.frames)}</li>
      <li><span class="count__k">листов</span>${digits(k.sheets)}</li>
      <li><span class="count__k">постов</span>${digits(k.posts)}</li>
    </ul>
  </div>
</section>`;
}

function boardHTML() {
  return `<section class="board" id="obyavleniya">
  <h2 class="board__title">объявления</h2>
  <div class="board__paper">
    <div class="board__list" id="board-current">
      <noscript><p class="ann__text">Объявления — в канале <a href="${CHANNEL}">@purrpurrmew</a>.</p></noscript>
    </div>
    <details class="board__past">
      <summary>прошлые, уже не действуют</summary>
      <div class="board__list board__list--past" id="board-past"></div>
    </details>
  </div>
</section>`;
}

/* ------------------------------- каркас -------------------------------- */
export function renderHead() {
  return `<header class="head" id="top">
  <p class="head__logo"><a href="${CHANNEL}" target="_blank" rel="noopener noreferrer" aria-label="телеграм-канал purrmeow tattoos"><img src="images/decorative/logo-square.png" width="317" height="317" alt=""></a></p>
  <h1 class="head__name">purrmeow tattoos</h1>
  <p class="head__sub">татуировки в Саратове</p>
  <div class="head__row">
    <p class="head__mark">мрачная нежнятина <span class="heart">♡</span></p>
    <nav class="head__nav" aria-label="разделы страницы">
      <a href="#top">начало</a><span aria-hidden="true">|</span><a href="#eskizy">эскизы</a><span aria-hidden="true">|</span><a href="#zapis">запись</a><span aria-hidden="true">|</span><a href="#obyavleniya">объявления</a><span aria-hidden="true">|</span><a href="${CHANNEL}" target="_blank" rel="noopener noreferrer">канал</a>
    </nav>
  </div>
</header>`;
}

export function renderPage() {
  const out = [];
  for (const block of FLOW) {
    if (block.type === "hero") out.push(heroHTML(byId(block.work), quoteById("q-food")));
    else if (block.type === "group") out.push(groupHTML(block));
    else if (block.type === "single") out.push(singleHTML(block));
    else if (block.type === "quote") out.push(quoteHTML(block));
    else if (block.type === "sheets") out.push(sheetsHTML());
    else if (block.type === "door") out.push(doorHTML());
    else if (block.type === "board") out.push(boardHTML());
    else throw new Error(`archive: неизвестный тип блока «${block.type}»`);
  }
  return out.join("\n\n");
}

export function renderFoot() {
  const k = counts();
  return `<footer class="foot">
  <p class="foot__line">© 2026 purrmeow tattoos</p>
  <p class="foot__links"><a href="${CHANNEL}" target="_blank" rel="noopener noreferrer">@purrpurrmew</a>
    <a href="${BOOKING}" target="_blank" rel="noopener noreferrer">@sappyvamp</a></p>
  <p class="foot__small">${countLabel(k.frames, "кадр", "кадра", "кадров")} ·
    ${countLabel(k.sheets, "лист", "листа", "листов")} · ${countLabel(k.posts, "пост", "поста", "постов")}</p>
  <p class="foot__meow">мяу <span class="star">★</span></p>
</footer>

<div class="bar" id="bar-wrap">
  <span class="bar__k">кадр</span>
  <b class="bar__post" id="metka-post">—</b>
  <span class="bar__date" id="metka-date">—</span>
  <span class="bar__state" id="metka-state">—</span>
  <span class="bar__fills"></span>
  <a class="bar__up" href="#top">наверх ↑</a>
  <span class="bar__line" id="bar" aria-hidden="true"></span>
</div>`;
}
