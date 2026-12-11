/* Сборка страницы из src/data/archive.js на этапе vite build.
   В браузер уходит обычный статический HTML: без рендера на клиенте.

   Авторская эстетика самодельной домашней страницы нулевых:
   асимметричные сетки кадров + режим «контакт-лист», 3 скина страницы
   (зелёный / ночь / ксерокс-зин), вырезанная в прозрачную тушь авторская
   графика из public/images/cut/*-ink.webp, кураторские стикеры и 88×31. */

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

function shotHTML(item, opt = {}) {
  const size = opt.s ? `${Math.round(opt.s / (opt.cols || 24) * 100)}vw` : "50vw";
  const label = item.caption || item.alt;
  const classes = ["shot"];
  if (opt.taped) classes.push("shot--taped");
  if (opt.polaroid) classes.push("shot--polaroid");

  const padPost = String(item.post).padStart(3, "0");
  const st = stateOf(item);
  const metaFoot = opt.polaroid
    ? `<span class="shot__printline" aria-hidden="true"><span>№ ${padPost} · ${esc(item.caption)}</span><span>${esc(st)} · ${dot(item.date)}</span></span>`
    : `<span class="shot__sheetmeta" aria-hidden="true"><b>#${padPost} ${esc(item.caption)}</b><span>${esc(st)} · ${dot(item.date)}</span></span>`;

  return `<figure class="${classes.join(" ")}"${place(opt)}` +
    ` data-caption="${esc(item.caption)}" data-note="${esc(item.note || "")}" data-link="${CHANNEL}/${item.post}"` +
    ` data-post="${item.post}" data-date="${dot(item.date)}"` +
    ` data-kind="${item.kind}" data-status="${item.status || ""}"` +
    ` data-state="${esc(st)}">` +
    `<button class="shot__btn" type="button" data-hint="кадр #${item.post}: ${esc(label)} (${esc(st)})" aria-label="открыть кадр крупно: ${esc(label)}` +
    `${item.note ? ", " + esc(item.note) : ""}, ${esc(st)}, ${dot(item.date)}, пост ${item.post}">` +
    imgTag(item, `(max-width: 760px) ${opt.m || 90}vw, ${size}`, !opt.eager) +
    `<span class="shot__tag" aria-hidden="true">#${item.post} · ${esc(st)}</span>` +
    metaFoot +
    `</button>` +
    `</figure>`;
}

/* ------------------------------- блоки --------------------------------- */
function heroHTML(work, quote) {
  const k = counts();
  const healedCount = WORKS.filter((w) => w.status === "healed").length;
  const otherCount = WORKS.filter((w) => w.kind === "process" || w.kind === "mockup").length;

  return `<section class="hero">
  <h2 class="hero__title">Помогите мне<br>заполнить<br>вашу кожу<br>татуировками!</h2>
  ${shotHTML(work, { eager: true, m: 76, taped: true, polaroid: true })}
  <div class="hero__say">
    <p class="hero__quote">«${soft(quote.text)}»</p>
    <p class="hero__go"><a class="hero__cta" href="#zapis" data-hint="перейти к записи в телеграме">записаться в телеграме&nbsp;→</a></p>
    <p class="hero__note">Саратов · свой эскиз или свободный лист · запись в <a href="${BOOKING}" target="_blank" rel="noopener noreferrer">@sappyvamp</a></p>
    <button class="inkcut inkcut--eye" type="button" data-msg="настоящий рисунок мастера · глаз следит за заживлением ★" data-hint="авторский рисунок тушью: глаз" aria-label="авторский рисунок глаза">
      <img src="images/cut/eye-ink.webp" width="265" height="232" alt="" decoding="async">
    </button>
  </div>
</section>

<section class="archive-bar" id="arkhiv" aria-label="управление архивом работ">
  <div class="archive-bar__filters" id="filterbar">
    <span class="archive-bar__label">архив:</span>
    <button class="tab-btn is-active" type="button" data-filter="all" data-hint="показать все кадры архива">всё <span>${k.frames}</span></button>
    <button class="tab-btn" type="button" data-filter="work" data-hint="только готовые татуировки">работы <span>${k.works}</span></button>
    <button class="tab-btn" type="button" data-filter="fresh" data-hint="свежие тату сразу после сеанса">свежее <span>${k.fresh}</span></button>
    <button class="tab-btn" type="button" data-filter="healed" data-hint="зажившие работы спустя время">зажившее <span>${healedCount}</span></button>
    <button class="tab-btn" type="button" data-filter="other" data-hint="рабочий процесс, трафареты и примерки">процесс / примерки <span>${otherCount}</span></button>
  </div>
  <div class="archive-bar__right">
    <span class="archive-bar__shown" id="shown-count" aria-live="polite">${k.frames} / ${k.frames}</span>
    <div class="view-switch" role="group" aria-label="вид галереи">
      <button class="view-btn is-active" type="button" data-view="collage" data-hint="авторский разбросанный коллаж">коллаж</button>
      <button class="view-btn" type="button" data-view="sheet" data-hint="индексная фотоплёнка с подписями">контакт-лист</button>
    </div>
  </div>
</section>`;
}

const soft = (text) => esc(text).replace(/-/g, "-<wbr>");

/* Кураторская графика к цитатам: настоящая тушь мастера + чистые стикеры */
const QUOTE_ART = {
  "q-healed": {
    type: "ink",
    cls: "inkcut--heart",
    src: "images/cut/heart-spikes-ink.webp",
    w: 197, h: 200,
    msg: "настоящий рисунок мастера · заживчики — лучший подарок ♡",
    label: "авторский рисунок: терновое сердце"
  },
  "q-bony": {
    type: "sticker",
    cls: "sticker--butterfly",
    src: "images/stickers/skull-butterfly.webp",
    w: 320, h: 287,
    msg: "костляво-агрессвное настроение активировано ☠",
    label: "стикер: бабочка-череп"
  },
  "q-calm": {
    type: "sticker",
    cls: "sticker--mooncat",
    src: "images/stickers/moon-cat.webp",
    w: 320, h: 348,
    msg: "purr purr mew ☾ созерцаю луну и рисую новые листы",
    label: "стикер: котик на луне"
  }
};

function quoteHTML(block) {
  const q = quoteById(block.id);
  const art = QUOTE_ART[block.id];
  const artMarkup = art
    ? `
  <button class="${art.type === "ink" ? "inkcut" : "sticker"} ${art.cls}" type="button" data-msg="${esc(art.msg)}" data-hint="${esc(art.label)}" aria-label="${esc(art.label)}">` +
      `<img src="${art.src}" width="${art.w}" height="${art.h}" alt="" loading="lazy" decoding="async"></button>`
    : "";
  return `<section class="say say--${block.tone}">` +
    `<p class="say__text">«${soft(q.text)}»</p>${artMarkup}` +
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
    (block.micro ? `
<p class="micro" style="--mx:${block.pad + 2}"><span class="micro__arrow" aria-hidden="true">↳</span> ${esc(block.micro)}</p>` : "");
}

function singleHTML(block) {
  const item = byId(block.id);
  return `<section class="one">
${shotHTML(item, { c: block.c, s: block.span, r: 1, cols: 24, m: 96, taped: true })}
</section>` +
    (block.micro ? `
<p class="micro" style="--mx:${Math.round(block.c / 24 * 100)}"><span class="micro__arrow" aria-hidden="true">↳</span> ${esc(block.micro)}</p>` : "");
}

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
      ` data-post="${s.post}" data-hint="открыть ${esc(s.format)} «${esc(s.name)}» в Telegram (пост #${s.post})">` +
      `<img src="${base}.webp" width="${w}" height="${h}"` +
      ` srcset="${base}-sm.webp 420w, ${base}.webp ${w}w"` +
      ` sizes="(max-width: 760px) 60vw, ${size}vw" alt="${esc(s.alt)}" loading="lazy" decoding="async">` +
      `<span class="sheet__cap"><em class="sheet__kind">[${esc(s.format)}]</em> ${esc(s.name)} <b>#${s.post} ↗</b></span>` +
      `</a>`;
  }).join("\n");
  return `<section class="sheets" id="eskizy">
  <div class="sheets__head">
    <div class="sheets__bar">
      <h2 class="sheets__title">эскизы</h2>
      <p class="sheets__sub">листы и примерки · клик открывает пост в канале · свободные уточняй в @sappyvamp</p>
    </div>
    <button class="sticker sticker--bunny" type="button" data-msg="зайка охраняет свободные эскизы ★" data-hint="стикер: готический зайка" aria-label="стикер: зайка эскизов">
      <img src="images/stickers/bunny-sketches.webp" width="300" height="338" alt="" loading="lazy" decoding="async">
    </button>
    <button class="inkcut inkcut--dagger" type="button" data-msg="настоящий эскиз кинжала от purrmeow 🗡" data-hint="авторский эскиз: кинжал" aria-label="авторский рисунок кинжала">
      <img src="images/cut/dagger-ink.webp" width="150" height="350" alt="" loading="lazy" decoding="async">
    </button>
  </div>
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
  <button class="sticker sticker--purr" type="button" data-msg="мяу! приходите бить красоту ♡" data-hint="стикер: сердце purr" aria-label="стикер: крылатое сердце purr">
    <img src="images/stickers/heart-purr.webp" width="320" height="203" alt="" loading="lazy" decoding="async">
  </button>
  <p class="door__k">запись</p>
  <div class="door__grid">
    <div class="door__left">
      <div class="door__actions">
        <p class="door__cta"><a class="btn" href="${BOOKING}" target="_blank" rel="noopener noreferrer" data-hint="написать мастеру в Telegram (@sappyvamp)">Написать мне!</a></p>
        <a class="door__online" href="${BOOKING}" target="_blank" rel="noopener noreferrer" data-hint="открыть чат с @sappyvamp" aria-label="online @sappyvamp">
          <img src="images/stickers/box-online.webp" width="240" height="92" alt="ONLINE @sappyvamp" loading="lazy" decoding="async">
        </a>
      </div>
      <ol class="door__memo">
        <li><b>01 /</b> скинь идею, референс или номер поста с эскизом</li>
        <li><b>02 /</b> напиши место на теле и примерный размер в см</li>
        <li><b>03 /</b> выберем день на сеанс в Саратове — <a href="${BOOKING}" target="_blank" rel="noopener noreferrer">@sappyvamp</a></li>
      </ol>
    </div>
    <div class="count">
      <p class="count__title">сейчас в канале</p>
      <ul class="count__row">
        <li><span class="count__k">кадров</span>${digits(k.frames)}</li>
        <li><span class="count__k">листов</span>${digits(k.sheets)}</li>
        <li><span class="count__k">постов</span>${digits(k.posts)}</li>
      </ul>
    </div>
  </div>
</section>`;
}

function boardHTML() {
  return `<section class="board" id="obyavleniya">
  <div class="board__head">
    <h2 class="board__title">объявления</h2>
    <button class="sticker sticker--nezh" type="button" data-msg="мрачная нежнятина ♡ фирменный стиль" data-hint="стикер: мрачная нежнятина" aria-label="стикер: мрачная нежнятина">
      <img src="images/stickers/heart-nezh.webp" width="380" height="227" alt="" loading="lazy" decoding="async">
    </button>
  </div>
  <div class="board__paper" id="notepad-win">
    <div class="sheetbar">
      <span class="sheetbar__title">★ доска объявлений · @purrpurrmew</span>
      <button class="sheetbar__toggle" type="button" id="notepad-min" aria-expanded="true" data-hint="свернуть или развернуть объявления">[свернуть]</button>
    </div>
    <div class="board__body" id="notepad-body">
      <div class="board__list" id="board-current">
        <noscript><p class="ann__text">Объявления — в канале <a href="${CHANNEL}">@purrpurrmew</a>.</p></noscript>
      </div>
      <details class="board__past">
        <summary>прошлые, уже не действуют</summary>
        <div class="board__list board__list--past" id="board-past"></div>
      </details>
    </div>
  </div>
</section>`;
}

/* ------------------------------- каркас -------------------------------- */
export function renderHead() {
  const tickerText = "★ PURRMEOW TATTOOS ★ САРАТОВ ★ МРАЧНАЯ НЕЖНЯТИНА ♡ ★ ЗАПИСЬ @SAPPYVAMP ★ КАНАЛ @PURRPURRMEW ★ НОВЫЕ ЭСКИЗЫ И ЗАЖИВЧИКИ ★ ";
  return `<div class="ticker" id="ticker" title="нажмите, чтобы остановить или запустить строку">
  <div class="ticker__track">
    <span>${tickerText}${tickerText}</span>
    <span aria-hidden="true">${tickerText}${tickerText}</span>
  </div>
</div>
<header class="head" id="top">
  <img class="cobweb cobweb--tr" src="images/stickers/cobweb-right.webp" width="164" height="162" alt="" aria-hidden="true" decoding="async">
  <div class="head__top">
    <div class="head__brand">
      <p class="head__logo"><a href="${CHANNEL}" id="logo-link" target="_blank" rel="noopener noreferrer" aria-label="телеграм-канал purrmeow tattoos" data-hint="телеграм-канал @purrpurrmew"><img src="images/decorative/logo-square.png" width="317" height="317" alt=""></a></p>
      <div class="head__titles">
        <h1 class="head__name">purrmeow tattoos</h1>
        <p class="head__sub">татуировки в Саратове</p>
      </div>
    </div>

    <aside class="passport" aria-label="паспорт страницы и выбор скина">
      <p class="passport__row"><span class="status-dot" aria-hidden="true"></span><span>запись: <b>открыта</b> · Саратов</span></p>
      <div class="passport__skins" role="group" aria-label="выбрать скин сайта">
        <span class="passport__k">скин:</span>
        <button class="skin-btn is-active" type="button" data-skin-set="green" data-hint="родной ярко-зелёный фон с искрами">зелёный</button>
        <button class="skin-btn" type="button" data-skin-set="night" data-hint="ночная готика: чёрный + розовый + жёлтый">ночь</button>
        <button class="skin-btn" type="button" data-skin-set="zine" data-hint="ч/б ксерокс-зин с проявлением цвета по наведению">зин</button>
      </div>
    </aside>
  </div>

  <div class="head__row">
    <p class="head__mark">мрачная нежнятина <span class="heart">♡</span></p>
    <nav class="head__nav" aria-label="разделы страницы">
      <a href="#top" data-hint="в самое начало">[начало]</a>
      <a href="#arkhiv" data-hint="архив работ и фильтр">[архив]</a>
      <a href="#eskizy" data-hint="свободные листы и примерки">[эскизы]</a>
      <a href="#zapis" data-hint="как записаться на сеанс">[запись]</a>
      <a href="#obyavleniya" data-hint="свежие новости и скидки">[объявления]</a>
      <a href="${CHANNEL}" target="_blank" rel="noopener noreferrer" data-hint="телеграм-канал @purrpurrmew">[канал ↗]</a>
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
  <img class="cobweb cobweb--bl" src="images/stickers/cobweb-left.webp" width="167" height="162" alt="" aria-hidden="true" loading="lazy" decoding="async">
  <div class="foot__grid">
    <div class="foot__main">
      <p class="foot__line">© 2026 purrmeow tattoos · Саратов</p>
      <p class="foot__links">
        <a href="${CHANNEL}" target="_blank" rel="noopener noreferrer" data-hint="канал в Telegram">@purrpurrmew</a>
        <a href="${BOOKING}" target="_blank" rel="noopener noreferrer" data-hint="личка для записи">@sappyvamp</a>
      </p>
      <p class="foot__small">${countLabel(k.frames, "кадр", "кадра", "кадров")} ·
        ${countLabel(k.sheets, "лист", "листа", "листов")} · ${countLabel(k.posts, "пост", "поста", "постов")} ·
        <span class="visit-counter">визитов с этого браузера: <b id="visit-num">0001</b></span></p>

      <p class="badges__label">кнопки 88×31 · можно потыкать:</p>
      <div class="badges" aria-label="веб-кнопки сайта 88×31">
        <a class="gbadge" href="${CHANNEL}" target="_blank" rel="noopener noreferrer" data-hint="канал purrmeow tattoos"><img src="images/stickers/badge-purrmeow.webp" width="176" height="62" alt="PURRMEOW TATTOOS" loading="lazy" decoding="async"></a>
        <a class="gbadge" href="${CHANNEL}" target="_blank" rel="noopener noreferrer" data-hint="телеграм @purrpurrmew"><img src="images/stickers/badge-tg.webp" width="176" height="62" alt="TG @PURRPURRMEW" loading="lazy" decoding="async"></a>
        <a class="gbadge" href="${BOOKING}" target="_blank" rel="noopener noreferrer" data-hint="запись открыта — написать @sappyvamp"><img src="images/stickers/badge-booking.webp" width="176" height="62" alt="BOOKING: OPEN" loading="lazy" decoding="async"></a>
        <button class="gbadge" type="button" data-badge="saratov" data-hint="татуировки в Саратове"><img src="images/stickers/badge-saratov.webp" width="176" height="62" alt="SARATOV TATTOO" loading="lazy" decoding="async"></button>
        <button class="gbadge" type="button" data-badge="nezh" data-hint="мрачная нежнятина"><img src="images/stickers/badge-nezh.webp" width="176" height="62" alt="МРАЧНАЯ НЕЖНЯТИНА" loading="lazy" decoding="async"></button>
        <button class="gbadge" type="button" data-badge="res" data-hint="проверить разрешение монитора"><img src="images/stickers/badge-1024.webp" width="176" height="62" alt="BEST VIEWED AT 1024×768" loading="lazy" decoding="async"></button>
        <button class="gbadge" type="button" data-badge="html" data-hint="сделано руками без конструкторов"><img src="images/stickers/badge-html.webp" width="176" height="62" alt="HANDMADE HTML" loading="lazy" decoding="async"></button>
        <button class="gbadge" type="button" data-badge="vamp" data-hint="vampiric tattoo club"><img src="images/stickers/badge-vampiric.webp" width="176" height="62" alt="VAMPIRIC TATTOO" loading="lazy" decoding="async"></button>
      </div>

      <p class="foot__meow">мяу <span class="star">★</span> <span class="foot__hint">секрет: набери на клавиатуре <b>purr</b></span></p>
    </div>

    <div class="foot__mascot">
      <button class="sticker sticker--mascot" type="button" data-msg="purrmeow tattoos ★ Саратов — спасибо, что доскроллили!" data-hint="маскот: вампирский котик из Саратова" aria-label="стикер-маскот: purrmeow tattoos Саратов">
        <img src="images/stickers/cat-saratov.webp" width="400" height="407" alt="" loading="lazy" decoding="async">
      </button>
    </div>
  </div>
</footer>

<div class="bar" id="bar-wrap">
  <span class="bar__cell bar__k" id="metka-label">кадр</span>
  <b class="bar__cell bar__post" id="metka-post">—</b>
  <span class="bar__cell bar__date" id="metka-date">—</span>
  <span class="bar__cell bar__state" id="metka-state">—</span>
  <span class="bar__fills"></span>
  <a class="bar__up" href="#top" data-hint="вернуться наверх">наверх ↑</a>
  <span class="bar__line" id="bar" aria-hidden="true"></span>
</div>`;
}
