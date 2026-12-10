/* Сборка страницы из src/data/archive.js на этапе vite build.
   В браузер уходит обычный статический HTML: без рендера на клиенте. */

import { CHANNEL, BOOKING, WORKS, SHEETS, QUOTES, FLOW, byId, counts } from "../src/data/archive.js";

const esc = (s) => String(s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const dot = (iso) => { const [y, m, d] = iso.split("-"); return `${d}.${m}.${y}`; };

const STATE = { fresh: "свежее", healed: "зажившее" };

/** 21 кадр / 6 листов / 22 публикации */
function plural(n, forms) {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return forms[0];
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return forms[1];
  return forms[2];
}
const worksLabel = (n) => `${n} ${plural(n, ["кадр работ", "кадра работ", "кадров работ"])}`;
const postsLabel = (n) => `${n} ${plural(n, ["публикация", "публикации", "публикаций"])}`;
const KIND = { work: "работа", sketch: "эскиз", mockup: "примерка", process: "процесс" };

function stateOf(item) {
  return STATE[item.status] || KIND[item.kind] || "";
}

function imgTag(item, sizes, lazy = true) {
  const { base, w, h } = item.img;
  const srcset = `${base}-sm.webp 420w, ${base}.webp ${w}w`;
  return `<img src="${base}.webp" width="${w}" height="${h}" srcset="${srcset}" sizes="${sizes}"` +
    ` alt="${esc(item.alt)}"${lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"'}>`;
}

function captionHTML(item) {
  const meta = [`пост ${item.post}`, dot(item.date), stateOf(item)].filter(Boolean).join(" · ");
  return `<figcaption class="cap">` +
    `<span class="cap__name">${esc(item.caption)}</span>` +
    (item.note ? `<span class="cap__note">${esc(item.note)}</span>` : "") +
    `<span class="cap__meta">${esc(meta)}</span>` +
    `</figcaption>`;
}

/** Кадр: кнопка лайтбокса + подпись-этикетка */
function figureHTML(item, opt = {}) {
  const style = opt.w ? ` style="--w:${opt.w}%;--m:${opt.m || opt.w}%"` : "";
  const cls = ["shot", "plate", opt.side ? `plate--${opt.side}` : "", opt.cls || ""].join(" ").trim();
  const label = item.caption || item.alt;
  return `<figure class="${cls}"${style}` +
    ` data-caption="${esc(item.caption)}" data-link="${CHANNEL}/${item.post}"` +
    ` data-post="${item.post}" data-date="${dot(item.date)}"` +
    ` data-kind="${item.kind}" data-status="${item.status || ""}"` +
    ` data-state="${esc(stateOf(item))}" data-name="${esc(label)}">` +
    `<button class="shot__btn" type="button" aria-label="открыть кадр: ${esc(label)}, пост ${item.post}">` +
    imgTag(item, opt.sizes || "(max-width: 860px) 90vw, 50vw") +
    `</button>` +
    captionHTML(item) +
    `</figure>`;
}

function quoteHTML(q, right, big) {
  return `<section class="say${right ? " say--right" : ""}${big ? " say--big" : ""}" data-post="${q.post}">` +
    `<p>«${esc(q.text)}»</p>` +
    `<span class="say__meta">пост ${q.post} · ${dot(q.date)}</span>` +
    `</section>`;
}

function sheetsHTML(quote, right) {
  const cards = SHEETS.map((s, i) => {
    const { base, w, h } = s.img;
    return `<a class="sheet s${i + 1}" href="${CHANNEL}/${s.post}" target="_blank" rel="noopener noreferrer"` +
      ` data-post="${s.post}">` +
      `<img src="${base}.webp" width="${w}" height="${h}"` +
      ` srcset="${base}-sm.webp 420w, ${base}.webp ${w}w"` +
      ` sizes="(max-width: 860px) 46vw, 22vw" alt="${esc(s.alt)}" loading="lazy" decoding="async">` +
      `<span class="sheet__top"><b>${esc(s.format)}</b><span>${dot(s.date)}</span></span>` +
      `<span class="sheet__name">${esc(s.name)}</span>` +
      `</a>`;
  }).join("\n");
  const k = counts();
  return `<section class="table" id="sheets" aria-labelledby="sheets-title">
  <div class="table__head"><span>листы</span><span>${k.sketches} ${plural(k.sketches, ["эскиз", "эскиза", "эскизов"])} · ${k.mockups} ${plural(k.mockups, ["примерка", "примерки", "примерок"])} · 2026</span></div>
  ${quote ? quoteHTML(quote, right) : ""}
  <h2 class="table__title" id="sheets-title">сет эскизов,<br>который ждёт кожу</h2>
  <div class="pack">${cards}</div>
  <p class="table__foot">эскизы модельные: рисуются под вашу кожу. примерки — рисунок на фото, это не татуировки.</p>
</section>`;
}

function doorHTML(quote, right) {
  const k = counts();
  return `<section class="door" id="booking" aria-labelledby="door-title">
  ${quote ? quoteHTML(quote, right) : ""}
  <h2 class="door__title" id="door-title">пишите<br>в телеграм</h2>
  <p class="door__lead">запись — в переписке. расскажу про эскизы, размеры и свободные окна.</p>
  <p class="door__cta"><a href="${BOOKING}" target="_blank" rel="noopener noreferrer">@sappyvamp →</a></p>
  <div class="door__board" id="board">
    <p class="door__board-title">объявления</p>
    <div class="door__list" id="board-current">
      <noscript><p class="ann__text">объявления — в канале <a href="${CHANNEL}">@purrpurrmew</a>.</p></noscript>
    </div>
    <details class="door__past"><summary>прошлые, уже не действуют</summary>
      <div class="door__list" id="board-past"></div>
    </details>
  </div>
  <p class="door__foot">${worksLabel(k.works)} · ${k.sheets} листов · ${postsLabel(k.posts)} · фото из канала @purrpurrmew</p>
</section>`;
}

/* ------------------------------- рама ---------------------------------- */
export function renderRail() {
  const k = counts();
  return `<aside class="rail">
  <div class="rail__top">
    <p class="rail__brand"><span>purrmeow</span> <span>tattoos</span></p>
    <p class="rail__place">саратов<br>2025—2026</p>
  </div>

  <div class="rail__metka" id="metka" aria-live="polite">
    <span class="rail__metka-k">кадр</span>
    <b id="metka-post">—</b>
    <span id="metka-date">—</span>
    <span id="metka-state">—</span>
  </div>

  <nav class="rail__nav" aria-label="разделы страницы">
    <a href="#sheets">листы</a>
    <a href="#booking">запись</a>
    <a href="#top">наверх</a>
  </nav>
  <span class="rail__bar" id="bar" aria-hidden="true"></span>
  <p class="rail__meow">мяу</p>
  <p class="rail__count">${worksLabel(k.works)}<br>${postsLabel(k.posts)}</p>
</aside>`;
}

export function renderPage() {
  const out = [];
  let quoteShift = 0;

  for (const block of FLOW) {
    if (block.type === "opening") {
      const w = byId(block.work);
      out.push(`<section class="open" id="top">
  <h1 class="open__title"><span>мрачная</span><span class="open__l2">нежнятина</span></h1>
  <figure class="open__pic shot" data-caption="${esc(w.caption)}" data-link="${CHANNEL}/${w.post}"
     data-post="${w.post}" data-date="${dot(w.date)}" data-kind="${w.kind}" data-status="${w.status}"
     data-state="${esc(stateOf(w))}" data-name="${esc(w.caption)}">
    <button class="shot__btn" type="button" aria-label="открыть кадр: ${esc(w.caption)}, пост ${w.post}">
      ${imgTag(w, "(max-width: 860px) 100vw, 44vw", false)}
    </button>
  </figure>
  <p class="open__meta">свежее · ${dot(w.date)} · пост ${w.post}</p>
  <p class="open__sub">татуировки в Саратове. <em>битые</em> по записи в телеграме, эскизы — под вашу кожу.</p>
  <p class="open__hint">листайте вдоль кожи ↓</p>
</section>`);
    } else if (block.type === "pair") {
      const figs = block.items.map((it, i) => figureHTML(byId(it.id), {
        w: it.w, m: it.m, side: i ? "right" : "left",
        sizes: i ? "(max-width: 860px) 60vw, 26vw" : "(max-width: 860px) 86vw, 44vw"
      })).join("\n");
      out.push(`<section class="pair">
  <div class="pair__head"><b>${esc(block.title)}</b><span>${esc(block.tie)}</span></div>
  <div class="pair__row">${figs}</div>
</section>`);
    } else if (block.type === "plate") {
      const it = byId(block.id);
      const fig = figureHTML(it, { w: block.w, m: block.m, side: block.side,
        cls: block.vertical ? "plate--vert" : "",
        sizes: `(max-width: 860px) ${block.m}vw, ${block.w}vw` });
      out.push(`<section class="plate-wrap">${fig}` +
        (block.note ? `<p class="plate-wrap__note">${esc(block.note)}</p>` : "") + `</section>`);
    } else if (block.type === "row") {
      const figs = block.items.map((it) => figureHTML(byId(it.id), {
        w: it.w, m: it.m, cls: "plate--row",
        sizes: `(max-width: 860px) ${it.m}vw, ${it.w}vw`
      })).join("\n");
      out.push(`<section class="row">${figs}` +
        (block.note ? `<p class="row__note">${esc(block.note)}</p>` : "") + `</section>`);
    } else if (block.type === "quote") {
      const q = QUOTES.find((x) => x.id === block.id);
      out.push(quoteHTML(q, quoteShift++ % 2 === 1, block.big));
    } else if (block.type === "sheets") {
      const q = QUOTES.find((x) => x.id === "q-sheets");
      out.push(sheetsHTML(q, quoteShift++ % 2 === 1));
    } else if (block.type === "door") {
      const q = QUOTES.find((x) => x.id === "q-calm");
      out.push(doorHTML(q, quoteShift++ % 2 === 1));
    }
  }

  out.push(`<footer class="foot">
  <span>© 2026 purrmeow tattoos</span>
  <span>фото из канала <a href="${CHANNEL}" target="_blank" rel="noopener noreferrer">@purrpurrmew</a></span>
  <span class="foot__sign">мяу</span>
</footer>`);

  return out.join("\n\n");
}

export function renderLabel() {
  const k = counts();
  return `${k.works} кадров · ${k.posts} публикаций`;
}
