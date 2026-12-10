/* Vite-плагин: подставляет разметку архива в index.html на этапе сборки.
   Данные лежат в src/data/archive.js, разметка собирается один раз —
   в браузер уходит статический HTML, как и раньше. */

import { renderHead, renderPage, renderFoot } from "./render-archive.mjs";

const MARKERS = {
  "ARCHIVE:head": () => renderHead(),
  "ARCHIVE:page": () => renderPage(),
  "ARCHIVE:foot": () => renderFoot()
};

export function archivePlugin() {
  return {
    name: "purrmeow-archive",
    enforce: "pre",
    transformIndexHtml(html, ctx) {
      // Собираем только настоящую страницу: прототипы и служебные html
      // уже содержат готовую разметку и маркеров не несут.
      if (ctx && ctx.filename && !/[\\/]index\.html$/.test(ctx.filename)) return html;
      let out = html;
      for (const [marker, build] of Object.entries(MARKERS)) {
        const token = `<!--${marker}-->`;
        if (!out.includes(token)) {
          this.error(`archive: в index.html нет маркера ${token}`);
        }
        out = out.replace(token, () => build());
      }
      if (/<!--ARCHIVE:/.test(out)) {
        this.error("archive: остались незаполненные маркеры");
      }
      return out;
    }
  };
}
