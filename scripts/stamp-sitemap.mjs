/* Подставляет в dist/sitemap.xml актуальный <lastmod>:
   дата последнего коммита, а если git недоступен — сегодняшняя дата (UTC). */

import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";

const DIST = resolve(process.argv[2] || "dist");
const file = join(DIST, "sitemap.xml");

function lastModified() {
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cs"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch { /* нет git или нет коммитов */ }
  return new Date().toISOString().slice(0, 10);
}

const date = lastModified();
const xml = readFileSync(file, "utf8");
if (!/<lastmod>[^<]*<\/lastmod>/.test(xml)) {
  console.error("sitemap.xml: в файле нет <lastmod>, нечего обновлять");
  process.exit(1);
}
writeFileSync(file, xml.replace(/<lastmod>[^<]*<\/lastmod>/g, `<lastmod>${date}</lastmod>`));
console.log(`sitemap.xml: lastmod = ${date}`);
