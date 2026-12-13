# purrmeow tattoos

Татуировки и эскизы в Саратове.

- Сайт: https://purrpurrmew.space/
- Telegram-канал: https://t.me/purrpurrmew
- Запись: https://t.me/sappyvamp

## Разработка

Нужен Node.js 22.12+ (в CI используется версия из `.nvmrc`).

```bash
npm ci            # установить зависимости
npm run dev       # локальный сервер Vite
npm run build     # production-сборка в dist/ + проверки данных и домена
npm run preview   # посмотреть собранный сайт
npm run lint      # ESLint
npm run check:data    # проверка src/data/archive.js (id, даты, картинки)
npm run check:domain  # проверка canonical, OG, sitemap, CNAME после сборки
```

## Как устроен проект

- `index.html` — оболочка страницы; разметка архива подставляется при сборке
  (`scripts/archive-plugin.mjs` + `scripts/render-archive.mjs`).
- `src/data/archive.js` — все работы, листы эскизов и цитаты, а также порядок блоков на странице (`FLOW`).
- `src/scripts/` — интерактив: `main.js` подключает и связывает фичи, а листовые
  (тост, звук, скины, синт, бегущая строка, искры, ЭЛТ, живая вкладка) лежат в
  `src/scripts/features/`; `src/styles/style.css` — стили, `src/assets/fonts/` — шрифты.
- `public/` — файлы, которые копируются в сборку как есть (картинки, CNAME, robots, sitemap, 404).

## Как добавить работу

1. Положите картинку и её уменьшенную версию с суффиксом `-sm` в `public/images/tattoos/`
   (например, `new-work.webp` и `new-work-sm.webp`, ширина `-sm` — 420px).
2. Добавьте запись в `WORKS` в `src/data/archive.js`: `id`, номер поста, дата, `alt`, зона, теги.
3. Поставьте `id` в нужное место `FLOW`.
4. Запустите `npm run build` — если что-то забыто (нет файла, повторился `id`, кадр вылез за сетку), сборка остановится с понятной ошибкой.

## Деплой

Автоматически на GitHub Pages при пуше в `main` (`.github/workflows/deploy.yml`):
линт → сборка → проверки → публикация. Домен задаётся файлом `public/CNAME`.
