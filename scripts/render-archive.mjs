/* Сборка разметки архива из src/data/archive.js.
   Работает на этапе сборки (Vite plugin), поэтому в HTML страницы попадает
   готовая статическая разметка — без клиентского рендера и без потери SEO. */

import { CHANNEL, ZONES, SHEETS, HERO, counts } from "../src/data/archive.js";

const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля",
  "августа", "сентября", "октября", "ноября", "декабря"];

const esc = (s) => String(s)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

/** 2026-12-01 → 01.12.2026 */
export function dotDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

/** 2026-12-01 → «1 декабря 2026» */
export function longDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

function plural(n, forms) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

function captionHTML(item, opts) {
  const parts = [];
  if (item.tag) parts.push(`<span class="ph__tag">${esc(item.tag)}</span>`);
  if (item.caption) {
    const kind = item.captionKind === "mono" ? "ph__mono"
      : item.captionKind === "cap-lg" ? "ph__cap ph__cap--lg"
        : item.captionKind === "cap-sm" ? "ph__cap ph__cap--sm"
          : "ph__cap";
    parts.push(`<figcaption class="${kind}">${esc(item.caption)}</figcaption>`);
  }
  if (opts.showDates && item.date) parts.push(`<span class="ph__date">${dotDate(item.date)}</span>`);
  return parts.join("");
}

function figureHTML(item, opts) {
  const { base, w, h } = item.img;
  const frame = item.frame ? ` ph--${item.frame}` : "";
  const classes = `shot ph${frame} ${item.cls || ""}`.trim();
  const srcset = `${base}-sm.webp 420w, ${base}.webp ${w}w`;
  const label = item.caption || item.alt || "фотографию";
  const load = item.priority
    ? ' fetchpriority="high"'
    : ' loading="lazy" decoding="async"';
  return [
    `<figure class="${classes}" data-caption="${esc(item.caption || "")}"`,
    ` data-link="${CHANNEL}/${item.post}" data-post="${item.post}"`,
    ` data-date="${dotDate(item.date)}" data-kind="${item.kind}">`,
    `<button class="shot__btn" type="button" aria-label="открыть фото: ${esc(label)}">`,
    `<img src="${base}.webp" width="${w}" height="${h}" srcset="${srcset}"`,
    ` sizes="${esc(item.sizes || "420px")}" alt="${esc(item.alt || "")}"${load}>`,
    `</button>`,
    captionHTML(item, opts),
    `</figure>`
  ].join("");
}

function insertHTML(item, opts) {
  switch (item.insert) {
    case "quote":
      return `<p class="cutquote ${item.cls || ""}">«${esc(item.quote)}»` +
        `<span class="cutquote__src">канал, ${dotDate(item.date)}</span></p>`;
    case "note":
      return `<p class="mono-note ${item.cls || ""}">${esc(item.text)}</p>`;
    case "cutout":
      return `<img class="cutout ${item.cls || ""}" src="${item.img.base}.webp"` +
        ` width="${item.img.w}" height="${item.img.h}" alt="" loading="lazy">`;
    case "announcements":
      return `<aside class="note-card ${item.cls || ""}" id="notes" aria-labelledby="notes-title">
          <p class="note-card__kicker" id="notes-title">объявления</p>
          <div class="note-card__list" id="board-notes">
            <noscript><p class="ann__text">объявления — в телеграм-канале <a href="${CHANNEL}" target="_blank" rel="noopener noreferrer">@purrpurrmew</a>.</p></noscript>
          </div>
          <details class="note-card__archive">
            <summary>старые, уже не действуют</summary>
            <div class="note-card__list" id="board-archive"></div>
          </details>
        </aside>`;
    default:
      return "";
  }
}

function itemHTML(item, opts) {
  return item.kind === "insert" ? insertHTML(item, opts) : figureHTML(item, opts);
}

/** Кадр в открытии страницы */
export function renderHero() {
  return figureHTML(HERO, { showDates: false });
}

/** Колонки зоны: top | bottom | old */
export function renderZone(zone) {
  const cols = ZONES[zone];
  const opts = { showDates: zone === "old" };
  return Object.entries(cols)
    .filter(([, items]) => items.length)
    .map(([name, items]) =>
      `<div class="col col--${name}">\n${items.map((i) => itemHTML(i, opts)).join("\n")}\n</div>`)
    .join("\n");
}

/** Разворот эскизов */
export function renderSheets() {
  return SHEETS.map((s) => {
    const { base, w, h } = s.img;
    const mark = s.kind === "mockup" ? "sheet__mark sheet__mark--mock" : "sheet__mark";
    const markText = s.kind === "mockup" ? "мокап" : "эскиз";
    return `<a class="sheet ${s.cls}" href="${CHANNEL}/${s.post}" target="_blank" rel="noopener noreferrer" data-post="${s.post}" data-date="${dotDate(s.date)}">
            <img src="${base}.webp" width="${w}" height="${h}" srcset="${base}-sm.webp 420w, ${base}.webp ${w}w"
                 sizes="${esc(s.sizes)}" alt="${esc(s.alt)}" loading="lazy" decoding="async">
            <span class="${mark}">${markText}</span>
            <span class="sheet__name">${esc(s.name)}</span>
            <span class="sheet__date">${dotDate(s.date)}</span>
          </a>`;
  }).join("\n");
}

/** Подпись под машинописной строкой: сколько кадров в архиве */
export function renderLabel() {
  const { works } = counts();
  return `работы · ${works} ${plural(works, ["кадр", "кадра", "кадров"])} из telegram-канала ↓`;
}

/** Счётчики для подвала/отчётов */
export function renderStats() {
  const { works, sketches, mockups } = counts();
  return { works, sketches, mockups };
}
