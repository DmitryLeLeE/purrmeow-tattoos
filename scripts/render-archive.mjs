/* Сборка страницы из src/data/archive.js на этапе vite build.
   В браузер уходит обычный статический HTML: без рендера на клиенте.

   Разметка нарочно простая и плоская — как на домашней странице 2009 года:
   заголовок, абзац, картинка в рамке, цветная полоса, подпись под кадром.
   Никаких компонентов, никакой дизайн-системы. */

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

function capHTML(item) {
  const meta = [`пост ${item.post}`, dot(item.date)].join(" · ");
  const state = stateOf(item);
  const badge = state
    ? ` · <span class="st${item.status === "fresh" ? " st--fresh" : ""}">${esc(state)}</span>`
    : "";
  return `<figcaption class="cap">` +
    `<span class="cap__name">${esc(item.caption)}</span>` +
    (item.note ? ` <span class="cap__note">${esc(item.note)}</span>` : "") +
    `<span class="cap__meta">${esc(meta)}${badge}</span>` +
    `</figcaption>`;
}

function shotHTML(item, opt = {}) {
  const depth = opt.w || 100;
  const cls = ["shot", opt.cls].filter(Boolean).join(" ");
  const label = item.caption || item.alt;
  return `<figure class="${cls}" style="--w:${depth}"` +
    ` data-caption="${esc(item.caption)}" data-link="${CHANNEL}/${item.post}"` +
    ` data-post="${item.post}" data-date="${dot(item.date)}"` +
    ` data-kind="${item.kind}" data-status="${item.status || ""}"` +
    ` data-state="${esc(stateOf(item))}">` +
    `<button class="shot__btn" type="button" aria-label="открыть кадр крупно: ${esc(label)}` +
    `${item.note ? ", " + esc(item.note) : ""}, ${esc(stateOf(item))}, ${dot(item.date)}, пост ${item.post}">` +
    imgTag(item, opt.sizes || `(max-width: 760px) ${opt.m || 90}vw, ${Math.round(depth * 9.6 / 10)}vw`, !opt.eager) +
    `</button>` +
    capHTML(item) +
    `</figure>`;
}

/* ------------------------------- блоки --------------------------------- */
function heroHTML(item) {
  return `<section class="hero">
  <h2 class="hero__title">Помогите мне<br>заполнить вашу<br>кожу татуировками!</h2>
  <div class="hero__row">
    ${shotHTML(item, { w: 100, cls: "hero__pic", m: 88, sizes: "(max-width: 760px) 88vw, 296px", eager: true })}
    <div class="hero__text">
      <p class="hero__lead">Звёзды, крылья, сердечки в&nbsp;шипах, паутинки и&nbsp;летучие мыши.</p>
      <p class="hero__plain">Татуировки в&nbsp;Саратове. Эскизы свои. Запись — в&nbsp;переписке.</p>
      <p class="hero__go"><a class="jump" href="#zapis">записаться →</a></p>
    </div>
  </div>
</section>`;
}

function quoteHTML(block) {
  const q = quoteById(block.id);
  const band = block.tone === "band";
  return `<section class="say${band ? " say--band" : ""}">` +
    `<p class="say__text">«${esc(q.text)}»</p>` +
    `<p class="say__meta">пост ${q.post} · ${dot(q.date)}</p>` +
    `</section>`;
}

function shotsHTML(block) {
  const figs = block.items.map((it) => {
    const item = byId(it.id);
    return shotHTML(item, {
      w: it.w,
      m: it.m,
      sizes: `(max-width: 760px) ${it.m || 90}vw, ${Math.round(it.w * 9.6 / 10)}vw`
    });
  }).join("\n");
  return `<section class="shots"${block.tag ? ` data-tag="${esc(block.tag)}"` : ""}>` +
    figs +
    (block.note ? `<p class="shots__note">${esc(block.note)}</p>` : "") +
    `</section>`;
}

function bigHTML(block) {
  const item = byId(block.id);
  return `<section class="big">` +
    shotHTML(item, { w: 100, m: 96, sizes: "(max-width: 760px) 96vw, 560px" }) +
    (block.note ? `<p class="big__note">${esc(block.note)}</p>` : "") +
    `</section>`;
}

function sheetsHTML() {
  const cards = SHEETS.map((s) => {
    const { base, w, h } = s.img;
    return `<a class="sheet" href="${CHANNEL}/${s.post}" target="_blank" rel="noopener noreferrer"` +
      ` data-post="${s.post}">` +
      `<img src="${base}.webp" width="${w}" height="${h}"` +
      ` srcset="${base}-sm.webp 420w, ${base}.webp ${w}w"` +
      ` sizes="(max-width: 760px) 44vw, 300px" alt="${esc(s.alt)}" loading="lazy" decoding="async">` +
      `<span class="sheet__name">${esc(s.name)}</span>` +
      `<span class="sheet__meta">${esc(s.format)} · ${dot(s.date)} · пост ${s.post}</span>` +
      `</a>`;
  }).join("\n");
  const k = counts();
  return `<section class="sheets" id="eskizy">
  <p class="rule" aria-hidden="true"><span>✶</span><span>✶</span><span>✶</span></p>
  <h2 class="sheets__title"><img class="cut cut--heart" src="images/cut/heart-spikes.webp" width="197" height="200" alt="" loading="lazy" decoding="async">эскизы</h2>
  <p class="sheets__sub">${countLabel(k.sketches, "лист", "листа", "листов")} и ${countLabel(k.mockups, "примерка", "примерки", "примерок")}. Все из канала, номера постов подписаны.</p>
  <div class="pack">${cards}</div>
  <p class="sheets__foot">Примерка — это не татуировка: эскиз наложен на фотографию.</p>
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
  <img class="cut cut--dagger" src="images/cut/dagger.webp" width="150" height="350" alt="" loading="lazy" decoding="async">
  <h2 class="door__title">запись</h2>
  <p class="door__lead">Пишите в&nbsp;телеграм. Работы и&nbsp;эскизы — в&nbsp;канале
    <a href="${CHANNEL}" target="_blank" rel="noopener noreferrer">@purrpurrmew</a>.</p>
  <p class="door__cta"><a class="btn" href="${BOOKING}" target="_blank" rel="noopener noreferrer">Написать мне!</a></p>
  <div class="count">
    <p class="count__title">всё это уже в канале</p>
    <ul class="count__row">
      <li><span class="count__k">кадров работ</span>${digits(k.works)}</li>
      <li><span class="count__k">листов эскизов</span>${digits(k.sheets)}</li>
      <li><span class="count__k">публикаций</span>${digits(k.posts)}</li>
    </ul>
  </div>
</section>`;
}

function boardHTML() {
  return `<section class="board" id="obyavleniya">
  <p class="rule" aria-hidden="true"><span>✶</span><span>✶</span><span>✶</span></p>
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
  <p class="head__mark">мрачная нежнятина <span class="heart">♡</span></p>
  <nav class="head__nav" aria-label="разделы страницы">
    <a href="#top">начало</a><span aria-hidden="true">|</span><a href="#eskizy">эскизы</a><span aria-hidden="true">|</span><a href="#zapis">запись</a><span aria-hidden="true">|</span><a href="#obyavleniya">объявления</a><span aria-hidden="true">|</span><a href="${CHANNEL}" target="_blank" rel="noopener noreferrer">канал</a>
  </nav>
</header>`;
}

export function renderPage() {
  const out = [];
  for (const block of FLOW) {
    if (block.type === "hero") out.push(heroHTML(byId(block.work)));
    else if (block.type === "shots") out.push(shotsHTML(block));
    else if (block.type === "big") out.push(bigHTML(block));
    else if (block.type === "quote") out.push(quoteHTML(block));
    else if (block.type === "sheets") out.push(sheetsHTML());
    else if (block.type === "door") out.push(doorHTML());
    else if (block.type === "board") out.push(boardHTML());
    else throw new Error(`archive: неизвестный тип блока «${block.type}»`);
  }
  return out.join("\n\n");
}

export function renderFoot() {  const k = counts();
  const updated = new Date().toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" });
  return `<footer class="foot">
  <p class="foot__line">© 2026 purrmeow tattoos · Саратов</p>
  <p class="foot__line">фотографии — из канала, запись — в переписке:</p>
  <p class="foot__links"><a href="${CHANNEL}" target="_blank" rel="noopener noreferrer">@purrpurrmew</a>
    <a href="${BOOKING}" target="_blank" rel="noopener noreferrer">@sappyvamp</a></p>
  <p class="foot__small">${countLabel(k.works, "кадр работ", "кадра работ", "кадров работ")} ·
    ${countLabel(k.sheets, "лист", "листа", "листов")} · ${countLabel(k.posts, "публикация", "публикации", "публикаций")} ·
    обновлено ${updated}</p>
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
