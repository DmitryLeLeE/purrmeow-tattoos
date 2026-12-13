/* Переключатель старого ЭЛТ-монитора: data-crt на <html> + запоминание выбора.
   Вызывается и кнопкой в шапке, и из секретного окна VAMPIRIC_CLUB. */

import { playSfx } from "./audio.js";
import { toast } from "./toast.js";

let crtToggle = null;
let crtOn = false;

function syncCrtUI() {
  if (!crtToggle) return;
  crtToggle.classList.toggle("is-active", crtOn);
  crtToggle.setAttribute("aria-pressed", crtOn ? "true" : "false");
  crtToggle.textContent = crtOn ? "ЭЛТ ★" : "ЭЛТ";
}

export function toggleCrt(silent) {
  crtOn = !crtOn;
  if (crtOn) document.documentElement.setAttribute("data-crt", "1");
  else document.documentElement.removeAttribute("data-crt");
  try { localStorage.setItem("purrmeow-crt", crtOn ? "1" : "0"); } catch (e) {}
  syncCrtUI();
  if (!silent) {
    playSfx("click");
    toast(crtOn ? "режим ЭЛТ-монитора включён ★" : "режим ЭЛТ-монитора выключен");
  }
}

export function initCrt() {
  crtToggle = document.getElementById("crt-toggle");
  crtOn = document.documentElement.getAttribute("data-crt") === "1";
  syncCrtUI();
  if (crtToggle) {
    crtToggle.addEventListener("click", function () { toggleCrt(false); });
  }
}
