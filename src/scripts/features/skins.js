/* Четыре скина + «вампирик» из книги секретов: data-skin на <html>, theme-color и живая
   пиксельная фавиконка рисуется прямо в data:URL. Выбор запоминается в localStorage. */

import { playSfx } from "./audio.js";
import { toast } from "./toast.js";

const THEME_COLORS = { green: "#189a18", night: "#0c0c10", zine: "#f1eee5", bit1: "#ff007f", vamp: "#0b0508" };
const SKIN_LABELS = {
  green: "родной зелёный ★",
  night: "ночная готика ☾",
  zine: "ксерокс-зин",
  bit1: "1-bit панк-растр ★",
  vamp: "секретный вампирик ☾"
};

let skinBtns = [];
let themeMeta = null;
let favLink = null;

function updateFavicon(skin) {
  if (!favLink) return;
  const bg = THEME_COLORS[skin] || "#189a18";
  const eye = skin === "vamp" ? "#ff1e4d" : (skin === "bit1" ? "#ff007f" : "#fff54f");
  const pink = skin === "vamp" ? "#ff9eb5" : (skin === "bit1" ? "#ff007f" : "#ff8fc8");
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">' +
    '<rect width="16" height="16" fill="' + bg + '"/>' +
    '<rect x="1" y="1" width="14" height="14" fill="#000"/>' +
    '<rect x="2" y="2" width="12" height="12" fill="#fff"/>' +
    '<rect x="3" y="3" width="2" height="2" fill="#000"/>' +
    '<rect x="11" y="3" width="2" height="2" fill="#000"/>' +
    '<rect x="3" y="5" width="10" height="6" fill="#000"/>' +
    '<rect x="5" y="11" width="6" height="2" fill="#000"/>' +
    '<rect x="7" y="6" width="2" height="1" fill="' + pink + '"/>' +
    '<rect x="5" y="7" width="1" height="1" fill="' + eye + '"/>' +
    '<rect x="10" y="7" width="1" height="1" fill="' + eye + '"/>' +
    '<rect x="7" y="9" width="2" height="1" fill="' + pink + '"/>' +
    '<rect x="6" y="10" width="1" height="1" fill="#fff"/>' +
    '<rect x="9" y="10" width="1" height="1" fill="#fff"/>' +
    '</svg>';
  favLink.href = "data:image/svg+xml," + encodeURIComponent(svg);
}

export function applySkin(skin, announce) {
  const clean = (skin === "night" || skin === "zine" || skin === "bit1" || skin === "vamp") ? skin : "green";
  if (clean === "green") document.documentElement.removeAttribute("data-skin");
  else document.documentElement.setAttribute("data-skin", clean);

  if (themeMeta) themeMeta.setAttribute("content", THEME_COLORS[clean]);
  updateFavicon(clean);
  skinBtns.forEach(function (b) {
    b.classList.toggle("is-active", b.getAttribute("data-skin-set") === clean);
  });
  try { localStorage.setItem("purrmeow-skin", clean); } catch (e) {}
  if (announce) {
    playSfx("click");
    toast("скин: " + SKIN_LABELS[clean]);
  }
}

export function initSkins() {
  skinBtns = Array.prototype.slice.call(document.querySelectorAll("[data-skin-set]"));
  themeMeta = document.querySelector('meta[name="theme-color"]');
  favLink = document.getElementById("favicon-svg");
  if (!skinBtns.length) return;

  let savedSkin = "green";
  try { savedSkin = localStorage.getItem("purrmeow-skin") || "green"; } catch (e) {}
  applySkin(savedSkin, false);
  skinBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applySkin(btn.getAttribute("data-skin-set"), true);
    });
  });
}
