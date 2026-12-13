/* Проверка данных архива (src/data/archive.js) до публикации.
   Ловит опечатки, которые иначе всплывают только на живом сайте:
   дубли id, битые даты, пропавшие картинки и -sm версии, кадры за пределами сетки.
   Запуск: npm run check:data (также выполняется после сборки). */

import { existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { WORKS, SHEETS, QUOTES, FLOW } from "../src/data/archive.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = join(ROOT, "public");
const errors = [];

const KINDS = new Set(["work", "sketch", "mockup", "process"]);
const STATUSES = new Set(["fresh", "healed", undefined, ""]);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function checkIds(list, label) {
  const seen = new Set();
  for (const item of list) {
    if (!item.id) errors.push(`${label}: запись без id (${JSON.stringify(item).slice(0, 60)}…)`);
    else if (seen.has(item.id)) errors.push(`${label}: повторяется id «${item.id}»`);
    seen.add(item.id);
  }
}

function checkDate(item, label) {
  if (item.date === undefined || item.date === "") return; // дата поста может быть неизвестна
  const ok = ISO_DATE.test(item.date) && !Number.isNaN(Date.parse(item.date));
  if (!ok) errors.push(`${label} «${item.id}»: дата «${item.date}» не в формате ГГГГ-ММ-ДД`);
}

function checkImage(item, label) {
  const img = item.img;
  if (!img || !img.base) return;
  for (const suffix of [".webp", "-sm.webp"]) {
    const rel = `${img.base}${suffix}`;
    if (!existsSync(join(PUBLIC, rel))) errors.push(`${label} «${item.id}»: нет файла public/${rel}`);
  }
  if (!Number.isFinite(img.w) || !Number.isFinite(img.h) || img.w <= 0 || img.h <= 0) {
    errors.push(`${label} «${item.id}»: у img не заданы w/h`);
  }
  if (!item.alt || !item.alt.trim()) errors.push(`${label} «${item.id}»: пустой alt`);
}

for (const [list, label] of [[WORKS, "WORKS"], [SHEETS, "SHEETS"], [QUOTES, "QUOTES"]]) {
  checkIds(list, label);
  for (const item of list) checkDate(item, label);
}
for (const list of [WORKS, SHEETS]) {
  const label = list === WORKS ? "WORKS" : "SHEETS";
  for (const item of list) {
    checkImage(item, label);
    if (item.kind && !KINDS.has(item.kind)) errors.push(`${label} «${item.id}»: неизвестный kind «${item.kind}»`);
    if (!STATUSES.has(item.status)) errors.push(`${label} «${item.id}»: неизвестный status «${item.status}»`);
  }
}

for (const block of FLOW) {
  if (block.type !== "group") continue;
  for (const it of block.items) {
    if (it.c < 1 || it.s < 1 || it.c + it.s - 1 > block.cols) {
      errors.push(`FLOW «${it.id}»: колонки c=${it.c}, s=${it.s} выходят за сетку из ${block.cols}`);
    }
  }
}

if (errors.length) {
  console.error("Data check FAILED:");
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}
console.log(`Data check OK: ${WORKS.length} кадров, ${SHEETS.length} листов, ${QUOTES.length} цитат`);
