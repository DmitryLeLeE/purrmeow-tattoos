/* Vite-плагин: подставляет разметку архива в index.html на этапе сборки.
   Данные лежат в src/data/archive.js, разметка собирается один раз —
   в браузер уходит статический HTML, как и раньше. */

import { renderRail, renderPage } from "./render-archive.mjs";

const MARKERS = {
  "ARCHIVE:rail": () => renderRail(),
  "ARCHIVE:page": () => renderPage()
};

export function archivePlugin() {
  return {
    name: "purrmeow-archive",
    enforce: "pre",
    transformIndexHtml(html) {
      let out = html;
      for (const [marker, build] of Object.entries(MARKERS)) {
        const token = `<!--${marker}-->`;
        if (!out.includes(token)) {
          this.error(`archive: в index.html нет маркера ${token}`);
        }
        out = out.replace(token, build());
      }
      if (/<!--ARCHIVE:/.test(out)) {
        this.error("archive: остались незаполненные маркеры");
      }
      return out;
    }
  };
}
