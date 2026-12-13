/* «Живая» вкладка браузера: ушёл со страницы — заголовок зовёт обратно. */

export function initLiveTab() {
  const baseTitle = document.title;
  document.addEventListener("visibilitychange", function () {
    document.title = document.hidden ? "мяу... вернись за тату ♡" : baseTitle;
  });
}
