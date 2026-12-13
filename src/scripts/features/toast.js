/* Тост снизу страницы (#toast): один элемент, один таймер, 2.8 с на показ. */

let el = null;
let timer = null;

export function initToast() {
  el = document.getElementById("toast");
}

export function toast(message) {
  if (!el) return;
  el.textContent = message;
  el.classList.add("is-on");
  clearTimeout(timer);
  timer = setTimeout(function () { el.classList.remove("is-on"); }, 2800);
}
