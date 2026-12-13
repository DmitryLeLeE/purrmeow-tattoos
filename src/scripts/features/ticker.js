/* Клик по бегущей строке ставит её на паузу и снимает с паузы. */

import { playSfx } from "./audio.js";
import { toast } from "./toast.js";

export function initTicker() {
  const ticker = document.getElementById("ticker");
  if (!ticker) return;
  ticker.addEventListener("click", function () {
    const paused = ticker.classList.toggle("is-paused");
    playSfx("click");
    toast(paused ? "бегущая строка на паузе" : "бегущая строка снова бежит ★");
  });
}
