/* Пиксельный шлейф искр за курсором 2000-х: SVG-звёздочки живут 560 мс.
   Включается только на точном указателе и при разрешённой анимации, состояние помнится. */

import { playSfx } from "./audio.js";
import { toast } from "./toast.js";

const SPARK_COLORS = ["#fff54f", "#ff8fc8", "#ffffff"];
const SVG_NS = "http://www.w3.org/2000/svg";

export function initSparks() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const toggle = document.getElementById("spark-toggle");

  let sparksOn = !reduceMotion && finePointer;
  try { if (localStorage.getItem("purrmeow-sparks") === "0") sparksOn = false; } catch (e) {}

  function syncSparkBtn() {
    if (!toggle) return;
    toggle.classList.toggle("is-active", sparksOn);
    toggle.setAttribute("aria-pressed", sparksOn ? "true" : "false");
    toggle.textContent = sparksOn ? "✦ искры" : "✧ без искр";
  }
  syncSparkBtn();

  if (toggle) {
    toggle.addEventListener("click", function () {
      sparksOn = !sparksOn;
      try { localStorage.setItem("purrmeow-sparks", sparksOn ? "1" : "0"); } catch (e) {}
      syncSparkBtn();
      playSfx("click");
      toast(sparksOn ? "шлейф искр включён ✦" : "шлейф искр выключен");
    });
  }

  if (!finePointer || reduceMotion) return;

  let lastSparkAt = 0;
  let sparkIdx = 0;
  document.addEventListener("mousemove", function (e) {
    if (!sparksOn) return;
    const now = Date.now();
    if (now - lastSparkAt < 58) return;
    lastSparkAt = now;

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 12 12");
    svg.setAttribute("class", "trail-dot");
    svg.style.left = (e.clientX + (Math.random() * 14 - 7)) + "px";
    svg.style.top = (e.clientY + (Math.random() * 14 - 7)) + "px";

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", "M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z");
    path.setAttribute("fill", SPARK_COLORS[sparkIdx++ % SPARK_COLORS.length]);
    path.setAttribute("stroke", "#000");
    path.setAttribute("stroke-width", "1.1");
    svg.appendChild(path);
    document.body.appendChild(svg);
    setTimeout(function () { if (svg.parentNode) svg.parentNode.removeChild(svg); }, 560);
  }, { passive: true });
}
