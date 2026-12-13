/* Сборка страницы из src/data/archive.js на этапе vite build.
   В браузер уходит статический HTML + авторские шрифты PurrThorn и PurrPixel,
   анимированные пиксельные стикеры и прозрачная тушь самого мастера. */

import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CHANNEL, BOOKING, WORKS, SHEETS, FLOW, byId, quoteById, counts
} from "../src/data/archive.js";

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), "..", "public");

const esc = (s) => String(s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const dot = (iso) => { if (!iso) return ""; const [y, m, d] = iso.split("-"); return `${d}.${m}.${y}`; };

const STATE = { fresh: "свежее", healed: "зажившее" };
const KIND = { work: "работа", sketch: "эскиз", mockup: "примерка", process: "процесс" };

function stateOf(item) {
  return STATE[item.status] || KIND[item.kind] || "";
}

/* ---------- проверка картинок: всё, что подписано в данных, лежит на диске ---- */
function checkFiles(base, where) {
  for (const suffix of [".webp", "-sm.webp"]) {
    if (!existsSync(join(PUBLIC, `${base}${suffix}`))) {
      throw new Error(`archive: у «${where}» нет файла public/${base}${suffix}`);
    }
  }
}
for (const item of [...WORKS, ...SHEETS]) checkFiles(item.img.base, item.id);

/* ------------------------------- орнаменты ----------------------------- */
const SIGIL_DIVIDER = `<svg class="sigil-svg" viewBox="0 0 220 26" width="220" height="26" aria-hidden="true">
  <path d="M2 13 H78 L92 6 L104 13 L110 2 L116 13 L128 6 L142 13 H218" fill="none" stroke="currentColor" stroke-width="2"/>
  <path d="M78 13 L92 20 L104 13 L110 24 L116 13 L128 20 L142 13" fill="none" stroke="currentColor" stroke-width="2"/>
  <polygon points="110,6 114,13 110,20 106,13" fill="var(--accent)"/>
  <polygon points="36,13 42,9 48,13 42,17" fill="var(--hi)" stroke="currentColor" stroke-width="1.5"/>
  <polygon points="172,13 178,9 184,13 178,17" fill="var(--hi)" stroke="currentColor" stroke-width="1.5"/>
</svg>`;

function chapterHTML(num, title, sub, id = "") {
  const idAttr = id ? ` id="${id}"` : "";
  return `<div class="chapter"${idAttr}>
  <span class="chapter__num">${esc(num)}</span>
  <span class="chapter__title">${esc(title)}</span>
  ${SIGIL_DIVIDER}
  <span class="chapter__sub">${esc(sub)}</span>
</div>`;
}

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

  const hasPost = Boolean(item.post);
  const padPost = hasPost ? String(item.post).padStart(3, "0") : "";
  const dateStr = dot(item.date);
  const st = stateOf(item);
  const metaParts = [st, dateStr].filter(Boolean).join(" · ");
  const metaFoot = opt.polaroid
    ? `<span class="shot__printline" aria-hidden="true"><span>${hasPost ? "№" + padPost + " · " : ""}${esc(item.caption)}</span><span>${esc(metaParts)}</span></span>`
    : `<span class="shot__sheetmeta" aria-hidden="true"><b>${hasPost ? "#" + padPost + " " : ""}${esc(item.caption)}</b><span>${esc(metaParts || "личный архив")}</span></span>`;
  const tagText = hasPost ? `#${item.post} · ${st}` : st;
  const hintPrefix = hasPost ? `кадр #${item.post}: ` : "работа: ";
  const ariaParts = [esc(label), item.note ? esc(item.note) : "", esc(st), dateStr, hasPost ? `пост ${item.post}` : "личный архив"].filter(Boolean).join(", ");

  return `<figure class="${classes.join(" ")}"${place(opt)}` +
    ` data-id="${esc(item.id)}" data-zone="${esc(item.zone || "")}" data-tags="${esc((item.tags || []).join(","))}"` +
    ` data-caption="${esc(item.caption)}" data-note="${esc(item.note || "")}" data-link="${hasPost ? `${CHANNEL}/${item.post}` : CHANNEL}"` +
    ` data-post="${hasPost ? item.post : ""}" data-date="${dateStr}"` +
    ` data-kind="${item.kind}" data-status="${item.status || ""}"` +
    ` data-state="${esc(st)}">` +
    `<button class="shot__btn" type="button" data-hint="${hintPrefix}${esc(label)} (${esc(st)})" aria-label="открыть кадр крупно: ${ariaParts}">` +
    imgTag(item, `(max-width: 760px) ${opt.m || 90}vw, ${size}`, !opt.eager) +
    `<span class="fav-mark" aria-hidden="true">♥</span><span class="shot__tag" aria-hidden="true">${esc(tagText)}</span>` +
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
  <div class="hero__left">
    <div class="hero__badges">
      <p class="hero__kicker">★ САРАТОВ · МРАЧНАЯ НЕЖНЯТИНА ★</p>
      <a class="hero__promo" id="promo-badge" href="#obyavleniya" hidden data-hint="перейти к актуальному объявлению">
        <span class="hero__promo-dot" aria-hidden="true">★</span>
        <span id="promo-badge-text"></span>
        <span aria-hidden="true">↓</span>
      </a>
    </div>
    <h2 class="hero__title">Помогите мне<br>заполнить<br>вашу кожу<br>татуировками!</h2>
    <p class="hero__quote">«${soft(quote.text)}»</p>
    <div class="hero__cta-row">
      <a class="hero__cta" href="#zapis" data-buzz="1" data-hint="перейти к записи и конструктору сообщения">записаться в телеграме&nbsp;→</a>
      <a class="hero__cta-alt" href="#eskizy" data-hint="смотреть свободные листы эскизов">листы эскизов ↓</a>
      <a class="hero__cta-alt" href="#kalka" data-hint="примерить эскизы на кальке или своём фото">примерочная ✦</a>
    </div>
    <div class="hero__bottom-row">
      <p class="hero__note">Саратов · свой эскиз или свободный лист · личка <a href="${BOOKING}" target="_blank" rel="noopener noreferrer">@sappyvamp</a></p>
      <button class="inkcut inkcut--eye" type="button" data-msg="настоящий рисунок мастера · глаз следит за заживлением ★" data-hint="авторская тушь: глаз (нажми!)" aria-label="авторский рисунок глаза">
        <img src="images/cut/eye-ink.webp" width="265" height="232" alt="" decoding="async">
      </button>
    </div>
  </div>

  <div class="hero__right">
    <span class="hero__new" aria-hidden="true"><img class="pix-gif" src="images/stickers/new-blink.gif" width="64" height="26" alt=""></span>
    <span class="crop-mark crop-mark--tl" aria-hidden="true">+</span>
    <span class="crop-mark crop-mark--tr" aria-hidden="true">+</span>
    <span class="crop-mark crop-mark--bl" aria-hidden="true">+</span>
    <span class="crop-mark crop-mark--br" aria-hidden="true">+</span>
    ${shotHTML(work, { eager: true, m: 78, taped: true, polaroid: true })}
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
    <button class="mood-pill" type="button" id="moodboard-btn" data-hint="открыть личный мудборд понравившихся работ">♡ мудборд <span id="moodboard-count">0</span></button>
    <span class="archive-bar__shown" id="shown-count" aria-live="polite">${k.frames} / ${k.frames}</span>
    <div class="view-switch" role="group" aria-label="вид галереи">
      <button class="view-btn is-active" type="button" data-view="collage" data-hint="авторский разбросанный коллаж">коллаж</button>
      <button class="view-btn" type="button" data-view="sheet" data-hint="индексная фотоплёнка с подписями">контакт-лист</button>
    </div>
  </div>
</section>

${chapterHTML("01 //", "КОЖА И ЧЕРНИЛА", "клик по любому кадру открывает лупу 1:1")}`;
}

const soft = (text) => esc(text).replace(/-/g, "-<wbr>");

const QUOTE_ART = {
  "q-healed": {
    type: "ink",
    id: "heart",
    cls: "inkcut--heart",
    src: "images/cut/heart-spikes-ink.webp",
    w: 197, h: 200,
    msg: "настоящий рисунок мастера · заживчики — лучший подарок ♡",
    label: "авторская тушь: терновое сердце"
  },
  "q-bony": {
    type: "sticker",
    id: "butterfly",
    cls: "sticker--butterfly",
    src: "images/stickers/skull-butterfly.gif",
    w: 216, h: 138,
    msg: "костляво-агрессвное настроение активировано ★ (можно перетаскивать!)",
    label: "стикер: бабочка-череп"
  },
  "q-calm": {
    type: "sticker",
    id: "mooncat",
    cls: "sticker--mooncat",
    src: "images/stickers/moon-cat.gif",
    w: 188, h: 202,
    msg: "purr purr mew ☾ созерцаю луну и рисую новые листы",
    label: "стикер: котик на луне"
  }
};

function quoteHTML(block) {
  const q = quoteById(block.id);
  const art = QUOTE_ART[block.id];
  const dragAttr = art && art.type === "sticker" ? ` data-drag="1" data-sticker-id="${art.id}"` : "";
  const artMarkup = art
    ? `\n  <button class="${art.type === "ink" ? "inkcut" : "sticker"} ${art.cls}" type="button"${dragAttr} data-msg="${esc(art.msg)}" data-hint="${esc(art.label)}" aria-label="${esc(art.label)}">` +
      `<img class="${art.type === "sticker" ? "pix-gif" : ""}" src="${art.src}" width="${art.w}" height="${art.h}" alt="" loading="lazy" decoding="async"></button>`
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
  const isMockups = block.items.some((it) => it.id === "mock-chest");
  const prefix = isMockups
    ? `${chapterHTML("05 //", "ПРОЦЕСС И ПРИМЕРКИ", "как эскиз ложится на тело до сеанса")}\n`
    : "";
  return `${prefix}<section class="g c${block.cols} p${block.pad}">
${items}
</section>` +
    (block.micro ? `\n<p class="micro" style="--mx:${block.pad + 2}"><span class="micro__arrow" aria-hidden="true">↳</span> ${esc(block.micro)}</p>` : "");
}

function singleHTML(block) {
  const item = byId(block.id);
  if (block.id === "teeth-healed") {
    const fresh = byId("teeth-fresh");
    return `<div class="zone zone--darkroom">
${chapterHTML("02 //", "СВЕЖЕЕ → ЗАЖИВШЕЕ", "потяни шторку влево-вправо по коже", "zazhivchik")}
<section class="compare-stage" id="compare-stage" aria-label="сравнение: зубки свежие и зажившие">
  <div class="compare-stage__head">
    <span class="compare-stage__pill compare-stage__pill--fresh">← СВЕЖЕЕ (сразу после сеанса)</span>
    <span class="compare-stage__pill compare-stage__pill--healed">ЗАЖИВШЕЕ (спокойная кожа) →</span>
  </div>

  <div class="compare-stage__main">
    <div class="compare-box" id="compare-box" style="--split:52%">
      <img class="compare-box__img compare-box__img--base" src="${item.img.base}.webp" width="${item.img.w}" height="${item.img.h}" alt="${esc(item.alt)}" loading="lazy" decoding="async">
      <div class="compare-box__overlay" aria-hidden="true">
        <img class="compare-box__img compare-box__img--top" src="${fresh.img.base}.webp" width="${fresh.img.w}" height="${fresh.img.h}" alt="" loading="lazy" decoding="async">
      </div>
      <div class="compare-box__line" aria-hidden="true">
        <span class="compare-box__knob">◄║►</span>
      </div>
      <input class="compare-box__range" id="compare-range" type="range" min="4" max="96" value="52" aria-label="шторка сравнения: слева свежее, справа зажившее" data-hint="двигай шторку: свежее ↔ зажившее">
    </div>
    <div class="compare-stage__presets" role="group" aria-label="быстрые положения шторки">
      <button class="compare-preset" type="button" data-split="92" data-hint="показать свежую татуировку">свежее</button>
      <button class="compare-preset is-active" type="button" data-split="50" data-hint="сравнить 50 на 50">50 / 50</button>
      <button class="compare-preset" type="button" data-split="8" data-hint="показать зажившую татуировку">зажившее</button>
    </div>
  </div>

  <div class="compare-stage__side">
    <p class="compare-stage__note"><b>пост #${item.post} · зубки</b><br>Наглядный пример, как яркая свежая краснота уходит, а чёрный контур остаётся чётким и плотным.</p>
    ${shotHTML(item, { c: 1, s: 24, r: 1, cols: 24, m: 70, taped: true })}
  </div>
</section>` +
      (block.micro ? `\n<p class="micro micro--on-dark" style="--mx:6"><span class="micro__arrow" aria-hidden="true">↳</span> ${esc(block.micro)}</p>` : "") +
      `\n</div>`;
  }

  return `<section class="one">
${shotHTML(item, { c: block.c, s: block.span, r: 1, cols: 24, m: 96, taped: true })}
</section>` +
    (block.micro ? `\n<p class="micro" style="--mx:${Math.round(block.c / 24 * 100)}"><span class="micro__arrow" aria-hidden="true">↳</span> ${esc(block.micro)}</p>` : "");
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
    return `<figure class="sheet"${place(p)}` +
      ` data-id="${esc(s.id)}" data-zone="${esc(s.zone || "")}" data-tags="${esc((s.tags || []).join(","))}"` +
      ` data-sheet="1" data-caption="${esc(s.name)}" data-note="${esc(s.format)}"` +
      ` data-link="${CHANNEL}/${s.post}" data-post="${s.post}" data-date="${dot(s.date)}"` +
      ` data-kind="${s.kind}" data-state="${esc(s.format)}">` +
      `<button class="sheet__btn" type="button"` +
      ` data-hint="открыть ${esc(s.format)} «${esc(s.name)}» крупно с лупой 1:1"` +
      ` aria-label="открыть ${esc(s.format)} «${esc(s.name)}» крупно, пост ${s.post}">` +
      `<img src="${base}.webp" width="${w}" height="${h}"` +
      ` srcset="${base}-sm.webp 420w, ${base}.webp ${w}w"` +
      ` sizes="(max-width: 760px) 60vw, ${size}vw" alt="${esc(s.alt)}" loading="lazy" decoding="async">` +
      `<span class="fav-mark" aria-hidden="true">♥</span><span class="sheet__cap"><em class="sheet__kind">[${esc(s.format)}]</em> ${esc(s.name)} <b>#${s.post} ⊕</b></span>` +
      `</button>` +
      `</figure>`;
  }).join("\n");

  return `<div class="zone zone--studio">
${chapterHTML("03 //", "СВОБОДНЫЕ ЛИСТЫ", "клик открывает лист крупно с лупой и кнопкой записи")}
<section class="sheets" id="eskizy">
  <div class="sheets__head">
    <div class="sheets__bar">
      <h2 class="sheets__title">эскизы</h2>
      <p class="sheets__sub">листы и примерки · рассмотри детали через лупу 1:1 и забери лист в @sappyvamp</p>
    </div>
    <button class="sticker sticker--bunny" type="button" data-drag="1" data-sticker-id="bunny" data-msg="зайка охраняет свободные эскизы ★ (перетащи меня!)" data-hint="стикер: готический зайка (можно двигать)" aria-label="стикер: зайка эскизов">
      <img class="pix-gif" src="images/stickers/bunny-sketches.gif" width="192" height="186" alt="" loading="lazy" decoding="async">
    </button>
    <button class="inkcut inkcut--dagger" type="button" data-msg="настоящий эскиз кинжала от purrmeow ★" data-hint="авторская тушь: кинжал" aria-label="авторский рисунок кинжала">
      <img src="images/cut/dagger-ink.webp" width="150" height="350" alt="" loading="lazy" decoding="async">
    </button>
  </div>
  <div class="wall">
${cards}
  </div>
</section>
</div>

${chapterHTML("04 //", "КАЛЬКА И КОНСТРУКТОР", "собери свой пиксель-эскиз по слоям, добавь текст или примерь на фото", "kalka")}
<section class="stencil" id="stencil-toy" aria-label="конструктор эскизов и примерочная на кальке">
  <div class="stencil__bar">
    <div class="stencil__cats" role="tablist" aria-label="категории элементов конструктора">
      <button class="st-cat is-active" type="button" role="tab" aria-selected="true" data-st-cat="parts" data-hint="крылья, рожки, венки, банты, цепи, ленты">модули <span>17</span></button>
      <button class="st-cat" type="button" role="tab" aria-selected="false" data-st-cat="sketches" data-hint="21 готовый пиксель-эскиз">эскизы <span>21</span></button>
      <button class="st-cat" type="button" role="tab" aria-selected="false" data-st-cat="base" data-hint="авторская тушь мастера, стикеры и символы">тушь / база <span>10</span></button>
      <button class="st-mix" type="button" id="stencil-mix" data-hint="собрать готовую многослойную композицию в один клик">🎲 собрать флеш</button>
    </div>

    <div class="stencil__group" data-st-panel="parts">
      <div class="stencil__picks" role="group" aria-label="пиксельные модули">
        <button class="st-btn st-btn--ico is-active" type="button" data-stamp="mod-bat-wings" data-label="крылья мыши" data-hint="пиксельный модуль: крылья мыши"><img class="pix-gif st-ico" src="images/kalka/bat-wings.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>крылья мыши</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-angel-wings" data-label="крылья ангела" data-hint="пиксельный модуль: крылья ангела"><img class="pix-gif st-ico" src="images/kalka/angel-wings.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>крылья ангела</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-thorn-wreath" data-label="венок шипов" data-hint="пиксельный модуль: венок шипов"><img class="pix-gif st-ico" src="images/kalka/thorn-wreath.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>венок шипов</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-cybersigil" data-label="киберсигилизм" data-hint="пиксельный модуль: киберсигилизм"><img class="pix-gif st-ico" src="images/kalka/cybersigil.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>киберсигилизм</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-goth-cross" data-label="готик-крест" data-hint="пиксельный модуль: готик-крест"><img class="pix-gif st-ico" src="images/kalka/goth-cross.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>готик-крест</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-moon-charms" data-label="луна с подвеской" data-hint="пиксельный модуль: луна с подвеской"><img class="pix-gif st-ico" src="images/kalka/moon-charms.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>луна с подвеской</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-horns" data-label="рожки" data-hint="пиксельный модуль: рожки"><img class="pix-gif st-ico" src="images/kalka/horns.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>рожки</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-halo" data-label="нимб с шипами" data-hint="пиксельный модуль: нимб с шипами"><img class="pix-gif st-ico" src="images/kalka/halo.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>нимб с шипами</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-crown" data-label="корона" data-hint="пиксельный модуль: корона"><img class="pix-gif st-ico" src="images/kalka/crown.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>корона</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-bow" data-label="бантик" data-hint="пиксельный модуль: бантик"><img class="pix-gif st-ico" src="images/kalka/bow.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>бантик</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-spider" data-label="паучок" data-hint="пиксельный модуль: паучок"><img class="pix-gif st-ico" src="images/kalka/spider.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>паучок</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-bandaid" data-label="пластырь" data-hint="пиксельный модуль: пластырь"><img class="pix-gif st-ico" src="images/kalka/bandaid.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>пластырь</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-barbed-wire" data-label="проволока" data-hint="пиксельный модуль: проволока"><img class="pix-gif st-ico" src="images/kalka/barbed-wire.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>проволока</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-chain-lock" data-label="цепь с замком" data-hint="пиксельный модуль: цепь с замком"><img class="pix-gif st-ico" src="images/kalka/chain-lock.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>цепь с замком</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-rose" data-label="роза" data-hint="пиксельный модуль: роза"><img class="pix-gif st-ico" src="images/kalka/rose.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>роза</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-teardrops" data-label="слёзы" data-hint="пиксельный модуль: слёзы"><img class="pix-gif st-ico" src="images/kalka/teardrops.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>слёзы</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="mod-ribbon" data-label="лента" data-hint="пиксельный модуль: лента"><img class="pix-gif st-ico" src="images/kalka/ribbon.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>лента</span></button>
      </div>
    </div>

    <div class="stencil__group" data-st-panel="sketches" hidden>
      <div class="stencil__picks" role="group" aria-label="пиксельные эскизы">
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-teeth" data-label="зубки" data-hint="пиксельный эскиз: зубки"><img class="pix-gif st-ico" src="images/roulette/teeth.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>зубки</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-thorn-heart" data-label="терновое сердце" data-hint="пиксельный эскиз: терновое сердце"><img class="pix-gif st-ico" src="images/roulette/thorn-heart.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>терновое сердце</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-cyber-cat" data-label="кибер-котик" data-hint="пиксельный эскиз: кибер-котик"><img class="pix-gif st-ico" src="images/roulette/cyber-cat.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>кибер-котик</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-moth-roses" data-label="мотылёк" data-hint="пиксельный эскиз: мотылёк"><img class="pix-gif st-ico" src="images/roulette/moth-roses.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>мотылёк</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-scissors" data-label="ножницы" data-hint="пиксельный эскиз: ножницы"><img class="pix-gif st-ico" src="images/roulette/scissors.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>ножницы</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-stars-cat" data-label="кот и звёзды" data-hint="пиксельный эскиз: кот и звёзды"><img class="pix-gif st-ico" src="images/roulette/stars-cat.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>кот и звёзды</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-bunny" data-label="зайка" data-hint="пиксельный эскиз: зайка"><img class="pix-gif st-ico" src="images/roulette/bunny.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>зайка</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-horror" data-label="страшилка" data-hint="пиксельный эскиз: страшилка"><img class="pix-gif st-ico" src="images/roulette/horror.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>страшилка</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-butterfly" data-label="бабочка" data-hint="пиксельный эскиз: бабочка"><img class="pix-gif st-ico" src="images/roulette/butterfly.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>бабочка</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-thorn-branch" data-label="ветка шипов" data-hint="пиксельный эскиз: ветка шипов"><img class="pix-gif st-ico" src="images/roulette/thorn-branch.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>ветка шипов</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-sun-moon" data-label="солнце и луна" data-hint="пиксельный эскиз: солнце и луна"><img class="pix-gif st-ico" src="images/roulette/sun-moon.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>солнце и луна</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-dagger" data-label="кинжал" data-hint="пиксельный эскиз: кинжал"><img class="pix-gif st-ico" src="images/roulette/dagger.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>кинжал</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-skull-wings" data-label="череп-крылья" data-hint="пиксельный эскиз: череп-крылья"><img class="pix-gif st-ico" src="images/roulette/skull-wings.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>череп-крылья</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-spiderweb" data-label="паутинка" data-hint="пиксельный эскиз: паутинка"><img class="pix-gif st-ico" src="images/roulette/spiderweb.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>паутинка</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-lotus" data-label="лотос" data-hint="пиксельный эскиз: лотос"><img class="pix-gif st-ico" src="images/roulette/lotus.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>лотос</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-bat" data-label="летучая мышь" data-hint="пиксельный эскиз: летучая мышь"><img class="pix-gif st-ico" src="images/roulette/bat.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>летучая мышь</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-goth-eye" data-label="глаз" data-hint="пиксельный эскиз: глаз"><img class="pix-gif st-ico" src="images/roulette/goth-eye.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>глаз</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-moon-cat" data-label="кот на луне" data-hint="пиксельный эскиз: кот на луне"><img class="pix-gif st-ico" src="images/roulette/moon-cat.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>кот на луне</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-spider-lily" data-label="паук и лилия" data-hint="пиксельный эскиз: паук и лилия"><img class="pix-gif st-ico" src="images/roulette/spider-lily.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>паук и лилия</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-cherries" data-label="вишенки" data-hint="пиксельный эскиз: вишенки"><img class="pix-gif st-ico" src="images/roulette/cherries.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>вишенки</span></button>
        <button class="st-btn st-btn--ico" type="button" data-stamp="sk-seraphim" data-label="серафим" data-hint="пиксельный эскиз: шестикрылый серафим"><img class="pix-gif st-ico" src="images/roulette/seraphim.webp" width="22" height="22" alt="" loading="lazy" decoding="async"><span>серафим</span></button>
      </div>
    </div>

    <div class="stencil__group" data-st-panel="base" hidden>
      <div class="stencil__picks" id="stencil-stamps" role="group" aria-label="тушь и стикеры">
        <button class="st-btn" type="button" data-stamp="eye" data-label="глаз тушью" data-hint="настоящий рисунок мастера: глаз">глаз</button>
        <button class="st-btn" type="button" data-stamp="heart" data-label="терновое сердце тушью" data-hint="настоящий рисунок мастера: терновое сердце">сердце</button>
        <button class="st-btn" type="button" data-stamp="dagger" data-label="кинжал тушью" data-hint="настоящий рисунок мастера: кинжал">кинжал</button>
        <button class="st-btn" type="button" data-stamp="mooncat" data-label="котик на луне" data-hint="пиксельный стикер: котик на луне">котик</button>
        <button class="st-btn" type="button" data-stamp="butterfly" data-label="мотылёк-череп" data-hint="пиксельный стикер: бабочка-череп">бабочка</button>
        <button class="st-btn" type="button" data-stamp="bunny" data-label="готический зайка" data-hint="пиксельный стикер: зайка">зайка</button>
        <button class="st-btn" type="button" data-stamp="vampcat" data-label="кот-вампир" data-hint="пиксельный стикер: кот-вампир">кот-вампир</button>
        <button class="st-btn" type="button" data-stamp="wireheart" data-label="сердце в шипах" data-hint="пиксельный стикер: сердце в шипах">шипы</button>
        <button class="st-btn" type="button" data-stamp="star" data-label="звёзды" data-hint="пиксельная звезда">★</button>
        <button class="st-btn" type="button" data-stamp="spark" data-label="искры" data-hint="четырёхлучевая искра">✦</button>
        <button class="st-btn st-btn--secret" type="button" id="stamp-secret" data-stamp="fangs" data-label="вампирские клыки" hidden data-hint="секретный штамп из книги секретов ☾">клыки ☾</button>
      </div>
    </div>

    <div class="stencil__controls">
      <div class="stencil__sub" role="group" aria-label="подложка для примерки">
        <span class="stencil__k">фон:</span>
        <button class="st-mini is-active" type="button" data-bg="paper" data-hint="фиолетовая трансферная калька">калька</button>
        <button class="st-mini" type="button" data-bg="chest" data-hint="примерка на груди">грудь</button>
        <button class="st-mini" type="button" data-bg="back" data-hint="примерка на спине">спина</button>
        <button class="st-mini" type="button" data-bg="belly" data-hint="примерка на животе">живот</button>
        <label class="st-mini st-mini--upload" data-hint="загрузить своё фото руки или ноги (локально, никуда не отправляется)">
          + своё фото
          <input type="file" id="stencil-upload" accept="image/*" hidden>
        </label>
      </div>

      <div class="stencil__sub" role="group" aria-label="режим чернил">
        <span class="stencil__k">стиль:</span>
        <button class="st-mini is-active" type="button" data-ink="color" data-hint="полноцветный 16-бит пиксель-арт">цвет</button>
        <button class="st-mini" type="button" data-ink="purple" data-hint="фиолетовый трансфер">калька</button>
        <button class="st-mini" type="button" data-ink="black" data-hint="чёрная тушь">тушь</button>
      </div>

      <div class="stencil__sub" role="group" aria-label="режимы холста">
        <button class="st-mini" type="button" id="stencil-sym" aria-pressed="false" data-hint="зеркальная симметрия относительно центра холста">симметрия ↔</button>
        <button class="st-mini" type="button" id="stencil-move" aria-pressed="false" data-hint="режим выбора и перетаскивания слоёв">двигать</button>
        <button class="st-mini" type="button" id="stencil-tilt" aria-pressed="false" data-hint="случайный лёгкий наклон при клике">криво</button>
      </div>
    </div>

    <div class="stencil__controls stencil__controls--layer">
      <div class="stencil__sub" role="group" aria-label="параметры штампа и выбранного слоя">
        <span class="stencil__k" id="stencil-sel-label">слой:</span>
        <button class="st-mini" type="button" data-size="0.65">S</button>
        <button class="st-mini is-active" type="button" data-size="1">M</button>
        <button class="st-mini" type="button" data-size="1.45">L</button>
        <button class="st-mini" type="button" id="stencil-scale-down" aria-label="уменьшить" data-hint="уменьшить (Shift+колесо)">−</button>
        <button class="st-mini" type="button" id="stencil-scale-up" aria-label="увеличить" data-hint="увеличить (Shift+колесо)">+</button>
        <button class="st-mini" type="button" id="stencil-rot-l" aria-label="повернуть влево" data-hint="повернуть влево (колесо мыши)">↺</button>
        <span class="stencil__readout" id="stencil-ang">0°</span>
        <button class="st-mini" type="button" id="stencil-rot-r" aria-label="повернуть вправо" data-hint="повернуть вправо (колесо мыши)">↻</button>
        <button class="st-mini" type="button" id="stencil-flip" aria-pressed="false" aria-label="отразить по горизонтали" data-hint="отзеркалить по горизонтали">⇄</button>
        <button class="st-mini" type="button" id="stencil-layer-down" aria-label="на слой ниже" data-hint="увести выбранный элемент на слой назад">↓ слой</button>
        <button class="st-mini" type="button" id="stencil-layer-up" aria-label="на слой выше" data-hint="поднять выбранный элемент на слой вперёд">↑ слой</button>
        <button class="st-mini" type="button" id="stencil-layer-dup" aria-label="дублировать выбранный слой" data-hint="дублировать выбранный элемент (Ctrl+D)">⧉ копия</button>
        <button class="st-mini st-mini--del" type="button" id="stencil-layer-del" aria-label="удалить выбранный слой" data-hint="удалить выбранный элемент (Del)">✕</button>
        <label class="st-alpha" data-hint="прозрачность слоя — удобно для реалистичной примерки на фото">
          <span>прозр.</span>
          <input class="st-alpha__range" id="stencil-alpha" type="range" min="25" max="100" value="100" aria-label="прозрачность слоя">
          <span class="st-alpha__val" id="stencil-alpha-val">100%</span>
        </label>
      </div>

      <div class="stencil__sub stencil__textbar" role="group" aria-label="добавить надпись на эскиз">
        <input class="st-input" id="stencil-text-input" type="text" maxlength="18" placeholder="слово (напр. purr)" aria-label="текст надписи для эскиза">
        <button class="st-mini" type="button" id="stencil-text-font" data-hint="переключить шрифт надписи: PurrThorn / PurrPixel">Thorn</button>
        <button class="st-mini st-mini--add" type="button" id="stencil-text-add" data-hint="добавить текстовый слой в центр листа">+ текст</button>
      </div>
    </div>
  </div>

  <div class="stencil__board">
    <canvas class="stencil__canvas" id="stencil-canvas" width="840" height="460" aria-label="конструктор эскизов и примерочная — кликните, чтобы поставить элемент"></canvas>
    <p class="stencil__hint" id="stencil-hint" aria-hidden="true">нажми «🎲 собрать флеш» или кликни по листу, чтобы собрать эскиз из пиксельных частей ★</p>
  </div>

  <div class="stencil__foot">
    <span class="stencil__stat" id="stencil-stat">слоёв: 0 · выбери модуль или нажми «🎲 собрать флеш»</span>
    <div class="stencil__actions">
      <button class="st-act" type="button" id="stencil-undo" data-hint="отменить последний шаг (Ctrl+Z)">отменить</button>
      <button class="st-act" type="button" id="stencil-clear" data-hint="очистить весь холст">очистить</button>
      <button class="st-act st-act--book" type="button" id="stencil-to-booking" data-hint="подставить собранный рецепт эскиза в запись">в запись →</button>
      <button class="st-act" type="button" id="stencil-save-alpha" data-hint="скачать собранный эскиз без фона (прозрачный PNG)">стикер .png ↓</button>
      <button class="st-act st-act--save" type="button" id="stencil-save" data-hint="скачать лист с фоном/фото в PNG">скачать .png ↓</button>
    </div>
  </div>
</section>`;
}

function digits(value, width = 4) {
  const padded = String(value).padStart(width, "0");
  return `<span class="count__digits" aria-hidden="true">` +
    padded.split("").map((d) => `<span class="count__d">${d}</span>`).join("") +
    `</span><span class="sr-only">${value}</span>`;
}

function bodyMapHTML() {
  return `<section class="bmap-wrap" id="zona" aria-label="интерактивная карта тела: ощущения и работы по зонам">
${chapterHTML("06 //", "КАРТА ТЕЛА", "нажми на силуэт или метку — ощущения, заживление и реальные работы")}
<div class="bmap">
  <div class="bmap__left">
    <div class="bmap__picks" role="group" aria-label="выбор зоны тела">
      <button class="bmap__tab is-active" type="button" data-bzone="рука">рука</button>
      <button class="bmap__tab" type="button" data-bzone="плечо">плечо</button>
      <button class="bmap__tab" type="button" data-bzone="грудь">грудь</button>
      <button class="bmap__tab" type="button" data-bzone="живот">живот</button>
      <button class="bmap__tab" type="button" data-bzone="спина">спина</button>
      <button class="bmap__tab" type="button" data-bzone="нога">нога</button>
      <button class="bmap__tab" type="button" data-bzone="шея">шея</button>
    </div>

    <div class="bmap__figures">
      <figure class="bmap__fig">
        <span class="bmap__figtag" aria-hidden="true">01 · FRONT</span>
        <svg class="bmap__svg" viewBox="0 0 200 360" role="img" aria-label="анатомическая схема тела, вид спереди">
          <g class="bmap__zones">
            <g class="bmap__zone-shape" data-bzone-shape="шея">
              <path d="M89 56 Q100 62 111 56 L113 73 Q100 78 87 73 Z"/>
            </g>
            <g class="bmap__zone-shape" data-bzone-shape="плечо">
              <path d="M52 80 Q65 72 78 75 L73 107 Q58 108 46 101 Z"/>
              <path d="M148 80 Q135 72 122 75 L127 107 Q142 108 154 101 Z"/>
            </g>
            <g class="bmap__zone-shape" data-bzone-shape="грудь">
              <path d="M75 76 Q100 82 125 76 L128 118 Q100 124 72 118 Z"/>
            </g>
            <g class="bmap__zone-shape" data-bzone-shape="живот">
              <path d="M72 120 Q100 125 128 120 L126 172 Q100 180 74 172 Z"/>
            </g>
            <g class="bmap__zone-shape is-active" data-bzone-shape="рука">
              <path d="M46 103 L66 108 L55 162 L44 202 L32 199 L38 152 Z"/>
              <path d="M154 103 L134 108 L145 162 L156 202 L168 199 L162 152 Z"/>
            </g>
            <g class="bmap__zone-shape" data-bzone-shape="нога">
              <path d="M68 186 L97 198 L93 266 L90 328 L74 328 L72 262 L66 218 Z"/>
              <path d="M132 186 L103 198 L107 266 L110 328 L126 328 L128 262 L134 218 Z"/>
            </g>
          </g>
          <g class="bmap__outline" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
            <ellipse cx="100" cy="34" rx="16" ry="20"/>
            <path d="M90 52 L88 68 C78 72 60 74 51 82 C44 89 41 116 37 148 L30 198 C29 205 32 214 37 215 C41 215 44 206 46 198 L58 148 L67 110 C67 132 69 148 72 162 C67 176 64 192 66 218 L72 264 L74 328 L66 340 L84 342 L91 328 L93 266 L98 206 L100 196 L102 206 L107 266 L109 328 L116 342 L134 340 L126 328 L128 264 L134 218 C136 192 133 176 128 162 C131 148 133 132 133 110 L142 148 L154 198 C156 206 159 215 163 215 C168 214 171 205 170 198 L163 148 C159 116 156 89 149 82 C140 74 122 72 112 68 L110 52"/>
            <path d="M74 82 Q100 90 126 82" stroke-width="1.3" opacity="0.55"/>
            <path d="M84 114 Q100 120 116 114" stroke-width="1.2" stroke-dasharray="3 4" opacity="0.45"/>
            <circle cx="100" cy="158" r="1.5" fill="currentColor" opacity="0.5"/>
            <path d="M77 254 Q83 258 89 254 M111 254 Q117 258 123 254" stroke-width="1.2" opacity="0.4"/>
          </g>
        </svg>
        <figcaption class="bmap__figcap">вид спереди</figcaption>
        <button class="bmap__pin" type="button" style="left:50%;top:19%" data-bzone="шея" aria-label="зона: шея">шея</button>
        <button class="bmap__pin" type="button" style="left:26%;top:25%" data-bzone="плечо" aria-label="зона: плечо">плечо</button>
        <button class="bmap__pin" type="button" style="left:50%;top:31%" data-bzone="грудь" aria-label="зона: грудь">грудь</button>
        <button class="bmap__pin" type="button" style="left:50%;top:44%" data-bzone="живот" aria-label="зона: живот">живот</button>
        <button class="bmap__pin is-active" type="button" style="left:19%;top:49%" data-bzone="рука" aria-label="зона: рука">рука</button>
        <button class="bmap__pin" type="button" style="left:60%;top:72%" data-bzone="нога" aria-label="зона: нога">нога</button>
      </figure>

      <figure class="bmap__fig">
        <span class="bmap__figtag" aria-hidden="true">02 · BACK</span>
        <svg class="bmap__svg" viewBox="0 0 200 360" role="img" aria-label="анатомическая схема тела, вид сзади">
          <g class="bmap__zones">
            <g class="bmap__zone-shape" data-bzone-shape="шея">
              <path d="M89 54 L111 54 L113 73 L87 73 Z"/>
            </g>
            <g class="bmap__zone-shape" data-bzone-shape="плечо">
              <path d="M52 80 Q65 72 78 75 L73 107 Q58 108 46 101 Z"/>
              <path d="M148 80 Q135 72 122 75 L127 107 Q142 108 154 101 Z"/>
            </g>
            <g class="bmap__zone-shape" data-bzone-shape="спина">
              <path d="M74 75 L126 75 L128 168 Q100 176 72 168 Z"/>
            </g>
            <g class="bmap__zone-shape is-active" data-bzone-shape="рука">
              <path d="M46 103 L66 108 L55 162 L44 202 L32 199 L38 152 Z"/>
              <path d="M154 103 L134 108 L145 162 L156 202 L168 199 L162 152 Z"/>
            </g>
            <g class="bmap__zone-shape" data-bzone-shape="нога">
              <path d="M68 194 L97 202 L93 266 L90 328 L74 328 L72 262 L66 220 Z"/>
              <path d="M132 194 L103 202 L107 266 L110 328 L126 328 L128 262 L134 220 Z"/>
            </g>
          </g>
          <g class="bmap__outline" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
            <ellipse cx="100" cy="34" rx="16" ry="20"/>
            <path d="M90 52 L88 68 C78 72 60 74 51 82 C44 89 41 116 37 148 L30 198 C29 205 32 214 37 215 C41 215 44 206 46 198 L58 148 L67 110 C67 132 69 148 72 162 C67 176 64 192 66 218 L72 264 L74 328 L66 340 L84 342 L91 328 L93 266 L98 206 L100 196 L102 206 L107 266 L109 328 L116 342 L134 340 L126 328 L128 264 L134 218 C136 192 133 176 128 162 C131 148 133 132 133 110 L142 148 L154 198 C156 206 159 215 163 215 C168 214 171 205 170 198 L163 148 C159 116 156 89 149 82 C140 74 122 72 112 68 L110 52"/>
            <path d="M100 68 V172" stroke-width="1.3" stroke-dasharray="3 4" opacity="0.55"/>
            <path d="M77 88 Q85 108 91 122 M123 88 Q115 108 109 122" stroke-width="1.3" opacity="0.5"/>
            <path d="M74 190 Q86 198 100 194 Q114 198 126 190" stroke-width="1.2" opacity="0.4"/>
          </g>
        </svg>
        <figcaption class="bmap__figcap">вид сзади</figcaption>
        <button class="bmap__pin" type="button" style="left:50%;top:19%" data-bzone="шея" aria-label="зона: шея (сзади)">шея</button>
        <button class="bmap__pin" type="button" style="left:74%;top:25%" data-bzone="плечо" aria-label="зона: плечо (сзади)">плечо</button>
        <button class="bmap__pin" type="button" style="left:50%;top:36%" data-bzone="спина" aria-label="зона: спина">спина</button>
        <button class="bmap__pin" type="button" style="left:40%;top:72%" data-bzone="нога" aria-label="зона: голень и бедро">нога</button>
      </figure>
    </div>
  </div>

  <div class="bmap__card" id="bmap-card" aria-live="polite">
    <div class="bmap__card-top">
      <span class="bmap__zone-tag" id="bmap-zone-name">РУКА (ПРЕДПЛЕЧЬЕ / ЗАПЯСТЬЕ)</span>
      <div class="bmap__pain-wrap">
        <span class="bmap__meter is-lv2" id="bmap-pain-meter" aria-hidden="true">
          <i class="is-on"></i><i class="is-on"></i><i></i><i></i><i></i>
        </span>
        <span class="bmap__pain" id="bmap-pain">2/5 · спокойно</span>
      </div>
    </div>
    <p class="bmap__feel" id="bmap-feel">Внешняя сторона предплечья — одна из самых спокойных зон для первой тату; на косточке запястья и внутреннем сгибе локтя ощущается острее (3–4/5).</p>
    <dl class="bmap__specs">
      <div><dt>сеанс:</dt><dd id="bmap-time">1–3 часа</dd></div>
      <div><dt>одежда:</dt><dd id="bmap-wear">футболка или рубашка с закатываемым рукавом</dd></div>
      <div><dt>заживление:</dt><dd id="bmap-heal">быстрое и спокойное — старайся не тереть тугим манжетом и ремешком часов.</dd></div>
    </dl>
    <div class="bmap__works-block">
      <p class="bmap__works-head" id="bmap-works-head">кадры из архива на этой зоне (клик открывает лупу):</p>
      <div class="bmap__thumbs" id="bmap-thumbs"></div>
    </div>
    <p class="bmap__disclaimer">шкала ориентировочная — ощущения индивидуальны и зависят от сна, стресса, размера и техники.</p>
    <div class="bmap__foot">
      <button class="bmap__book" type="button" id="bmap-book" data-hint="подставить выбранную зону в сообщение для записи">выбрать зону для записи →</button>
      <button class="bmap__try" type="button" id="bmap-try" hidden data-hint="открыть примерочную #kalka сразу с этой зоной">примерить в #kalka ✦</button>
    </div>
  </div>
</div>
</section>`;
}

function doorHTML() {
  const k = counts();
  return `<section class="door" id="zapis">
  <button class="sticker sticker--purr" type="button" data-drag="1" data-sticker-id="purr" data-msg="мяу! приходите бить красоту ♡" data-hint="стикер: сердце purr (можно двигать)" aria-label="стикер: крылатое сердце purr">
    <img class="pix-gif" src="images/stickers/heart-purr.gif" width="188" height="128" alt="" loading="lazy" decoding="async">
  </button>
  <p class="door__k">запись</p>

  <div class="door__grid">
    <div class="door__left">
      <div class="door__actions">
        <p class="door__cta"><a class="btn" href="${BOOKING}" target="_blank" rel="noopener noreferrer" data-buzz="1" data-hint="написать мастеру в Telegram (@sappyvamp)">Написать мне!</a></p>
        <a class="door__online" href="${BOOKING}" target="_blank" rel="noopener noreferrer" data-hint="открыть чат с @sappyvamp" aria-label="online @sappyvamp">
          <img class="pix-gif" src="images/stickers/online-blink.gif" width="240" height="72" alt="ONLINE @sappyvamp" loading="lazy" decoding="async">
        </a>
      </div>

      <div class="roulette" id="roulette" aria-label="тату-рулетка: случайная идея">
        <div class="roulette__top">
          <span class="roulette__title">★ НЕ ЗНАЕШЬ, ЧТО НАБИТЬ? КРУТИ РУЛЕТКУ</span>
          <button class="roulette__spin" type="button" id="roulette-spin" data-hint="вытянуть случайный мотив и место">КРУТИТЬ ★</button>
        </div>
        <div class="roulette__stage">
          <div class="roulette__art" id="roulette-art">
            <img class="pix-gif roulette__img" id="reel-img" src="images/roulette/cyber-cat.webp" width="144" height="144" alt="пиксельный эскиз: кибер-котик" loading="lazy" decoding="async">
          </div>
          <div class="roulette__reels" aria-live="polite">
            <div class="reel"><span class="reel__k">мотив</span><b class="reel__v" id="reel-motif">кибер-котик</b></div>
            <div class="reel"><span class="reel__k">место</span><b class="reel__v" id="reel-place">предплечье</b></div>
            <div class="reel"><span class="reel__k">размер</span><b class="reel__v" id="reel-size">8–15 см</b></div>
          </div>
        </div>
        <div class="roulette__foot">
          <span class="roulette__note" id="roulette-note">нажми «крутить» — выпадет один из 21 пиксель-эскиза</span>
          <div class="roulette__acts">
            <button class="roulette__ticket" type="button" id="roulette-ticket" data-hint="собрать вертикальный билет-пророчество 9:16 для сторис">билет 9:16 ✦</button>
            <button class="roulette__apply" type="button" id="roulette-apply" hidden data-hint="перенести выпавшую идею в сообщение ниже">в сообщение ↓</button>
          </div>
        </div>
      </div>

      <div class="builder" id="booking-builder" aria-label="конструктор сообщения для записи">
        <p class="builder__head">★ собрать сообщение для @sappyvamp за 5 секунд:</p>
        <div class="builder__group">
          <span class="builder__k">место:</span>
          <div class="builder__pills" data-bgroup="place">
            <button class="pill is-active" type="button" data-val="рука">рука</button>
            <button class="pill" type="button" data-val="нога">нога</button>
            <button class="pill" type="button" data-val="плечо">плечо</button>
            <button class="pill" type="button" data-val="спина">спина</button>
            <button class="pill" type="button" data-val="грудь">грудь</button>
            <button class="pill" type="button" data-val="живот">живот</button>
            <button class="pill" type="button" data-val="шея">шея</button>
          </div>
        </div>
        <div class="builder__group">
          <span class="builder__k">размер:</span>
          <div class="builder__pills" data-bgroup="size">
            <button class="pill" type="button" data-val="мини (до 7 см)">до 7 см</button>
            <button class="pill is-active" type="button" data-val="средний (8–15 см)">8–15 см</button>
            <button class="pill" type="button" data-val="крупный (15+ см)">15+ см</button>
          </div>
        </div>
        <div class="builder__group">
          <span class="builder__k">эскиз:</span>
          <div class="builder__pills" data-bgroup="idea">
            <button class="pill is-active" type="button" data-val="лист из канала">лист из канала</button>
            <button class="pill" type="button" data-val="свой референс">свой референс</button>
            <button class="pill" type="button" data-val="придумаем вместе">придумаем вместе</button>
          </div>
        </div>
        <p class="builder__preview" id="builder-preview">«Привет! Хочу набить тату в Саратове: рука, средний (8–15 см), лист из канала.»</p>
        <div class="builder__btns">
          <a class="builder__send" id="builder-send" href="${BOOKING}" target="_blank" rel="noopener noreferrer" data-hint="открыть Telegram с готовым текстом">отправить в Telegram ↗</a>
          <button class="builder__copy" type="button" id="builder-copy" data-hint="скопировать текст в буфер">скопировать</button>
          <button class="builder__mood" type="button" id="builder-mood" hidden data-hint="добавить все номера постов из твоего мудборда">+ мой мудборд (<span id="builder-mood-n">0</span>)</button>
        </div>
      </div>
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
  return `<div class="zine-spread">
<section class="memo" id="pamyatka" aria-label="карманная памятка перед сеансом и по уходу">
  <div class="memo__card">
    <div class="memo__spine">
      <span class="memo__tag">★ ВКЛАДЫШ · SIDE A / SIDE B</span>
      <h2 class="memo__title">памятка</h2>
      <span class="memo__city">Саратов · @sappyvamp</span>
    </div>

    <div class="memo__tabs" role="tablist" aria-label="разделы памятки">
      <button class="memo__tab is-active" type="button" role="tab" id="tab-before" aria-selected="true" aria-controls="panel-before" data-memo-tab="before">01. до сеанса</button>
      <button class="memo__tab" type="button" role="tab" id="tab-care" aria-selected="false" aria-controls="panel-care" data-memo-tab="care">02. уход и заживление</button>
      <button class="memo__tab" type="button" role="tab" id="tab-price" aria-selected="false" aria-controls="panel-price" data-memo-tab="price">03. эскиз и запись</button>
      <button class="memo__tab memo__tab--contra" type="button" role="tab" id="tab-contra" aria-selected="false" aria-controls="panel-contra" data-memo-tab="contra">04. противопоказания</button>
    </div>

    <div class="memo__panels">
      <div class="memo__panel" id="panel-before" role="tabpanel" aria-labelledby="tab-before">
        <ul class="memo__list">
          <li><b>выспись и поешь</b> за 1–2 часа до сеанса — на голодный желудок кожа и голова устают быстрее.</li>
          <li><b>без алкоголя за сутки</b> до татуировки — так кожа спокойнее принимает пигмент и меньше кровит.</li>
          <li><b>удобная свободная одежда</b> с лёгким доступом к зоне татуировки, которую не жалко случайно задеть краской.</li>
          <li><b>без самовольных обезболивающих кремов</b> — если переживаешь за ощущения, обсудим это заранее до сеанса.</li>
          <li><b>если нервничаешь — это нормально</b>, можно взять с собой наушники, воду или сладкое, на сеансе всё спокойно.</li>
        </ul>
      </div>

      <div class="memo__panel" id="panel-care" role="tabpanel" aria-labelledby="tab-care" hidden>
        <div class="care-tl" id="care-timeline">
          <div class="care-tl__tabs" role="group" aria-label="этапы заживления татуировки">
            <button class="care-tl__btn is-active" type="button" data-care-stage="d1">дни 1–3</button>
            <button class="care-tl__btn" type="button" data-care-stage="d4">дни 4–7</button>
            <button class="care-tl__btn" type="button" data-care-stage="d8">дни 8–14</button>
            <button class="care-tl__btn" type="button" data-care-stage="d30">30+ дней</button>
          </div>
          <div class="care-tl__box" aria-live="polite">
            <b class="care-tl__title" id="care-stage-title">Свежая тату: лёгкая краснота, тепло и сукровица — это норма</b>
            <p class="care-tl__text" id="care-stage-text">Спокойно носи плёнку по схеме мастера или аккуратно промывай тёплой водой с мягким мылом, промакивай бумажным полотенцем и наноси тонкий слой крема.</p>
          </div>
        </div>
        <ul class="memo__list">
          <li><b>чистота и аккуратность:</b> мой татуировку чистыми руками тёплой водой с мягким мылом без отдушек и промакивай чистым бумажным полотенцем.</li>
          <li><b>увлажнение без перебора:</b> тонкий слой заживляющего крема — кожа должна дышать, а не преть.</li>
          <li><b>не сдирай и не чеши корочки</b>, даже если очень хочется — иначе можно вытащить кусочек контура.</li>
          <li><b>на первые 2–4 недели:</b> пауза от бани, сауны, бассейна, горячих ванн и активного загара; на солнце после заживления используй SPF. Точную схему ухода расскажу лично после сеанса.</li>
        </ul>
      </div>

      <div class="memo__panel" id="panel-price" role="tabpanel" aria-labelledby="tab-price" hidden>
        <ul class="memo__list">
          <li><b>свободные листы или свой эскиз:</b> можно забрать любой свободный рисунок из канала <a href="${CHANNEL}" target="_blank" rel="noopener noreferrer">@purrpurrmew</a> или прислать свою идею / референсы.</li>
          <li><b>как узнать стоимость:</b> скинь в <a href="${BOOKING}" target="_blank" rel="noopener noreferrer">@sappyvamp</a> идею или номер поста, место на теле и примерный размер в сантиметрах.</li>
          <li><b>примерка перед сеансом:</b> размер и посадку на коже обязательно посмотрим вместе на трансфере до начала работы.</li>
          <li><b>приходи за «заживчиками»:</b> очень люблю фоткать зажившие татуировки спустя месяц — пиши, если хочешь забежать на кадр ♡</li>
        </ul>
      </div>
      <div class="memo__panel" id="panel-contra" role="tabpanel" aria-labelledby="tab-contra" hidden>
        <div class="contra" id="contra-box">
          <div class="contra__cat is-ok" id="contra-cat">
            <div class="contra__cat-wrapper">
              <img class="pix-gif contra__img" id="contra-img" src="images/stickers/contra-ok.gif" width="128" height="108" alt="котик проверяет противопоказания" loading="lazy" decoding="async">
            </div>
            <div class="contra__speech">
              <span class="contra__badge" id="contra-badge">♡ МУРРР · КОТИК ОДОБРЯЕТ ★</span>
              <p class="contra__msg" id="contra-msg">Противопоказаний нет — котик доволен, кожа готова к сеансу! Можно смело записываться.</p>
            </div>
          </div>

          <p class="contra__group-title">временные (лучше перенести сеанс):</p>
          <div class="contra__list">
            <label class="contra__item"><input type="checkbox" data-contra="temp"><span>температура, ОРВИ, воспаление или приём антибиотиков</span></label>
            <label class="contra__item"><input type="checkbox" data-contra="temp"><span>беременность или период грудного вскармливания</span></label>
            <label class="contra__item"><input type="checkbox" data-contra="temp"><span>повреждения кожи, ожог, высыпания или герпес в зоне тату</span></label>
            <label class="contra__item"><input type="checkbox" data-contra="temp"><span>алкоголь или кроворазжижающие препараты за последние 24 часа</span></label>
          </div>

          <p class="contra__group-title">серьёзные (нужна консультация врача / нельзя бить):</p>
          <div class="contra__list">
            <label class="contra__item"><input type="checkbox" data-contra="hard"><span>нарушения свёртываемости крови (гемофилия и др.)</span></label>
            <label class="contra__item"><input type="checkbox" data-contra="hard"><span>декомпенсированный диабет, эпилепсия или онкология</span></label>
            <label class="contra__item"><input type="checkbox" data-contra="hard"><span>сильные аллергии на пигменты или склонность к келоидным рубцам</span></label>
            <label class="contra__item"><input type="checkbox" data-contra="hard"><span>возраст до 18 лет (без согласия родителя)</span></label>
          </div>

          <div class="contra__foot">
            <button class="contra__btn contra__btn--primary" type="button" id="contra-check">всё чисто → записаться ♡</button>
            <button class="contra__btn" type="button" id="contra-reset">сбросить галочки</button>
          </div>
          <p class="contra__note">чек-лист носит справочный характер и не заменяет консультацию врача.</p>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="board" id="obyavleniya">
  <div class="board__head">
    <h2 class="board__title">объявления <img class="pix-gif board__new" src="images/stickers/new-blink.gif" width="64" height="26" alt=""></h2>
    <button class="sticker sticker--nezh" type="button" data-drag="1" data-sticker-id="nezh" data-msg="мрачная нежнятина ♡ фирменный стиль (перетащи меня!)" data-hint="стикер: мрачная нежнятина (можно двигать)" aria-label="стикер: мрачная нежнятина">
      <img class="pix-gif" src="images/stickers/heart-nezh.gif" width="212" height="134" alt="" loading="lazy" decoding="async">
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
</section>
</div>`;
}

/* ------------------------------- каркас -------------------------------- */
export function renderHead() {
  const tickerText = "★ PURRMEOW TATTOOS ★ САРАТОВ ★ МРАЧНАЯ НЕЖНЯТИНА ♡ ★ ЗАПИСЬ @SAPPYVAMP ★ КАНАЛ @PURRPURRMEW ★ НОВЫЕ ЭСКИЗЫ И ЗАЖИВЧИКИ ★ ";
  return `<a class="skip-link" href="#main">к содержимому</a>
<div class="ticker" id="ticker" title="нажмите, чтобы остановить или запустить строку">
  <div class="ticker__track">
    <span id="ticker-a">${tickerText}${tickerText}</span>
    <span id="ticker-b" aria-hidden="true">${tickerText}${tickerText}</span>
  </div>
</div>
<header class="head" id="top">
  <img class="cobweb cobweb--tr pix-gif" src="images/stickers/cobweb-right.gif" width="128" height="128" alt="" aria-hidden="true" decoding="async">
  <div class="head__top">
    <div class="head__brand">
      <p class="head__logo"><a href="${CHANNEL}" id="logo-link" target="_blank" rel="noopener noreferrer" aria-label="телеграм-канал purrmeow tattoos" data-hint="телеграм-канал @purrpurrmew"><img src="images/decorative/logo-square.webp" width="256" height="256" alt=""></a></p>
      <div class="head__titles">
        <h1 class="head__name">purrmeow tattoos</h1>
        <p class="head__sub">татуировки в Саратове</p>
      </div>
    </div>

    <div class="head__widgets">
      <aside class="synth" id="synth" aria-label="мини-плеер нулевых">
        <div class="synth__top">
          <span class="synth__led" id="synth-led" aria-hidden="true"></span>
          <span class="synth__track" id="synth-track">01. night_needle.xm</span>
          <canvas class="synth__eq" id="synth-eq" width="76" height="18" aria-hidden="true"></canvas>
        </div>
        <div class="synth__ctrl">
          <button class="synth__btn" type="button" id="synth-prev" aria-label="предыдущий трек" data-hint="предыдущий трек синта">◄</button>
          <button class="synth__btn synth__btn--play" type="button" id="synth-play" aria-pressed="false" data-hint="включить 8-бит синт-фон нулевых">▶ PLAY</button>
          <button class="synth__btn" type="button" id="synth-next" aria-label="следующий трек" data-hint="следующий трек синта">►</button>
          <button class="synth__btn" type="button" id="sfx-toggle" aria-pressed="false" data-hint="вкл/выкл 8-бит клики и звук машинки">♪ SFX</button>
        </div>
      </aside>

      <aside class="passport" aria-label="паспорт страницы, время Саратова и выбор скина">
        <p class="passport__row">
          <span class="status-dot" aria-hidden="true"></span>
          <span class="passport__clock" id="saratov-clock" data-hint="точное время в Саратове (UTC+4)">Саратов · --:--</span>
          <button class="spark-toggle" type="button" id="welcome-btn" data-hint="открыть короткий путеводитель по сайту">? гид</button>
          <button class="spark-toggle secrets-pill" type="button" id="secrets-btn" data-hint="книга секретов: найди 5 из 7 и открой секретный скин">★ 0/7</button>
          <button class="spark-toggle" type="button" id="crt-toggle" aria-pressed="false" data-hint="вкл/выкл режим старого ЭЛТ-монитора">ЭЛТ</button>
          <button class="spark-toggle is-active" type="button" id="spark-toggle" aria-pressed="true" data-hint="вкл/выкл пиксельный шлейф искр за курсором">✦ искры</button>
        </p>
        <div class="passport__skins" role="group" aria-label="выбрать скин сайта">
          <span class="passport__k">скин:</span>
          <button class="skin-btn is-active" type="button" data-skin-set="green" data-hint="родной ярко-зелёный фон с искрами">зелёный</button>
          <button class="skin-btn" type="button" data-skin-set="night" data-hint="ночная готика: чёрный + розовый + жёлтый">ночь</button>
          <button class="skin-btn" type="button" data-skin-set="zine" data-hint="ч/б ксерокс-зин с проявлением цвета по наведению">зин</button>
          <button class="skin-btn" type="button" data-skin-set="bit1" data-hint="жёсткий 1-битный панк-зин: чёрный + белый + неон-розовый">1-bit</button>
          <button class="skin-btn skin-btn--vamp" type="button" data-skin-set="vamp" id="skin-vamp-btn" hidden data-hint="секретный скин из книги секретов: обсидиан + алый">вампирик ☾</button>
        </div>
      </aside>
    </div>
  </div>

  <div class="head__row">
    <p class="head__mark">мрачная нежнятина <span class="heart">♡</span></p>
    <nav class="head__nav" aria-label="разделы страницы">
      <a href="#top" data-hint="в самое начало">[начало]</a>
      <a href="#arkhiv" data-hint="архив работ и фильтр">[архив]</a>
      <a href="#zazhivchik" data-hint="интерактивное сравнение: свежее ↔ зажившее">[заживчик]</a>
      <a href="#eskizy" data-hint="свободные листы и примерки">[эскизы]</a>
      <a href="#kalka" data-hint="примерочная и штампы на кальке">[примерочная]</a>
      <a href="#zona" data-hint="карта тела: ощущения и работы по зонам">[зоны]</a>
      <a href="#zapis" data-hint="рулетка идей и запись">[запись]</a>
      <a href="#pamyatka" data-hint="памятка: до и после сеанса">[памятка]</a>
      <a href="#obyavleniya" data-hint="свежие новости и скидки">[объявления]</a>
      <a href="${CHANNEL}" target="_blank" rel="noopener noreferrer" data-hint="телеграм-канал @purrpurrmew">[канал ↗]</a>
    </nav>
  </div>
</header>`;
}

export function renderPage() {
  const out = [];
  FLOW.forEach((block) => {
    if (block.type === "hero") out.push(heroHTML(byId(block.work), quoteById("q-food")));
    else if (block.type === "group") out.push(groupHTML(block));
    else if (block.type === "single") out.push(singleHTML(block));
    else if (block.type === "quote") out.push(quoteHTML(block));
    else if (block.type === "sheets") out.push(sheetsHTML());
    else if (block.type === "door") { out.push(bodyMapHTML()); out.push(doorHTML()); }
    else if (block.type === "board") out.push(boardHTML());
    else throw new Error(`archive: неизвестный тип блока «${block.type}»`);
  });
  return out.join("\n\n");
}

export function renderFoot() {
  return `<footer class="foot">
  <img class="cobweb cobweb--bl pix-gif" src="images/stickers/cobweb-left.gif" width="128" height="128" alt="" aria-hidden="true" loading="lazy" decoding="async">
  <div class="foot__grid">
    <div class="foot__main">
      <p class="foot__line">© 2026 purrmeow tattoos · Саратов</p>
      <p class="foot__links">
        <a href="${CHANNEL}" target="_blank" rel="noopener noreferrer" data-hint="канал в Telegram">@purrpurrmew</a>
        <a href="${BOOKING}" target="_blank" rel="noopener noreferrer" data-hint="личка для записи">@sappyvamp</a>
      </p>

      <div class="badges" aria-label="значки сайта">
        <a class="gbadge" href="${CHANNEL}" target="_blank" rel="noopener noreferrer" data-hint="канал purrmeow tattoos"><img class="pix-gif" src="images/stickers/badge-purrmeow.gif" width="176" height="62" alt="PURRMEOW TATTOOS" loading="lazy" decoding="async"></a>
        <a class="gbadge" href="${CHANNEL}" target="_blank" rel="noopener noreferrer" data-hint="телеграм @purrpurrmew"><img class="pix-gif" src="images/stickers/badge-tg.gif" width="176" height="62" alt="TG @PURRPURRMEW" loading="lazy" decoding="async"></a>
        <a class="gbadge" href="${BOOKING}" target="_blank" rel="noopener noreferrer" data-hint="запись открыта — написать @sappyvamp"><img class="pix-gif" src="images/stickers/badge-booking.gif" width="176" height="62" alt="BOOKING: OPEN" loading="lazy" decoding="async"></a>
        <button class="gbadge" type="button" data-badge="saratov" data-hint="татуировки в Саратове"><img class="pix-gif" src="images/stickers/badge-saratov.gif" width="176" height="62" alt="SARATOV TATTOO" loading="lazy" decoding="async"></button>
        <button class="gbadge" type="button" data-badge="nezh" data-hint="мрачная нежнятина"><img class="pix-gif" src="images/stickers/badge-nezh.gif" width="176" height="62" alt="МРАЧНАЯ НЕЖНЯТИНА" loading="lazy" decoding="async"></button>
        <button class="gbadge" type="button" data-badge="res" data-hint="проверить разрешение монитора (×3 — секрет!)"><img class="pix-gif" src="images/stickers/badge-1024.gif" width="176" height="62" alt="BEST VIEWED AT 1024×768" loading="lazy" decoding="async"></button>
        <button class="gbadge" type="button" data-badge="html" data-hint="собрано руками без шаблонов (×3 — секрет!)"><img class="pix-gif" src="images/stickers/badge-html.gif" width="176" height="62" alt="HANDMADE HTML" loading="lazy" decoding="async"></button>
        <button class="gbadge" type="button" data-badge="vamp" data-hint="vampiric tattoo club"><img class="pix-gif" src="images/stickers/badge-vampiric.gif" width="176" height="62" alt="VAMPIRIC TATTOO" loading="lazy" decoding="async"></button>
      </div>

      <div class="foot__meta-row">
        <p class="foot__meow">мяу <span class="star">★</span></p>
        <button class="foot__reset" type="button" id="reset-stickers" hidden data-hint="вернуть все переклеенные стикеры на исходные места">[вернуть стикеры на место]</button>
      </div>
    </div>

    <div class="foot__mascot">
      <button class="sticker sticker--mascot" type="button" data-drag="1" data-sticker-id="mascot" data-msg="purrmeow tattoos ★ Саратов — спасибо, что доскроллили!" data-hint="маскот: вампирский котик из Саратова" aria-label="стикер-маскот: purrmeow tattoos Саратов">
        <img class="pix-gif" src="images/stickers/cat-saratov.gif" width="208" height="176" alt="" loading="lazy" decoding="async">
      </button>
    </div>
  </div>
</footer>

<nav class="rail" id="side-rail" aria-label="быстрая навигация по главам">
  <a class="rail__dot is-active" href="#top" data-sec="top" data-hint="00 · начало">00</a>
  <a class="rail__dot" href="#arkhiv" data-sec="arkhiv" data-hint="01 · архив работ">01</a>
  <a class="rail__dot" href="#zazhivchik" data-sec="zazhivchik" data-hint="02 · свежее ↔ зажившее">02</a>
  <a class="rail__dot" href="#eskizy" data-sec="eskizy" data-hint="03 · свободные листы">03</a>
  <a class="rail__dot" href="#kalka" data-sec="kalka" data-hint="04 · калька и примерочная">04</a>
  <a class="rail__dot" href="#zona" data-sec="zona" data-hint="06 · карта тела">06</a>
  <a class="rail__dot" href="#zapis" data-sec="zapis" data-hint="запись и рулетка">✎</a>
  <a class="rail__dot" href="#pamyatka" data-sec="pamyatka" data-hint="★ памятка и объявления">★</a>
</nav>

<div class="bar" id="bar-wrap">
  <button class="neko" id="neko-pet" type="button" aria-label="пиксельный котик purrmeow — клик погладить, двойной клик отпустить гулять" data-hint="клик — погладить, двойной клик — отпустить бегать за курсором ♡">
    <span class="neko__bubble" id="neko-bubble" role="status" aria-live="polite" hidden></span>
    <span class="neko__zzz" aria-hidden="true">zZ</span>
    <img class="pix-gif" id="neko-img" src="images/stickers/neko-walk.gif" width="40" height="32" alt="">
  </button>
  <span class="bar__cell bar__k" id="metka-label">кадр</span>
  <b class="bar__cell bar__post" id="metka-post">—</b>
  <span class="bar__cell bar__date" id="metka-date">—</span>
  <span class="bar__cell bar__state" id="metka-state">—</span>
  <span class="bar__fills"></span>
  <a class="bar__up" href="#top" data-hint="вернуться наверх">наверх ↑</a>
  <span class="bar__line" id="bar" aria-hidden="true"></span>
</div>`;
}
