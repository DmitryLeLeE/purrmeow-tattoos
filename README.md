# purrmeow tattoos

Сайт тату-мастера **purrmeow tattoos** из Саратова: работы, эскизы, «мрачная нежнятина» и запись через Telegram.

Сделан как намеренно наивная личная страничка конца 2000-х, вдохновлённая SaveWalterWhite.com из «Во все тяжкие», но целиком на своих материалах. Никаких стоковых татуировок, выдуманных отзывов, цен и адресов.

* Рабочая публикация: https://dmitrylelee.github.io/purrmeow-tattoos/
* Домен: https://purrmeow.ink/ (заявлен, см. раздел «Домен»)
* Репозиторий: https://github.com/DmitryLeLeE/purrmeow-tattoos
* Telegram-канал: https://t.me/purrpurrmew
* Запись: https://t.me/sappyvamp

## Стек

* [Vite](https://vite.dev/) 8 — сборка и dev-сервер.
* Чистые HTML5, CSS3 и JavaScript: без React и других тяжёлых фреймворков.
* GitHub Actions + GitHub Pages — сборка и публикация.
* Локальные шрифты (Caveat, Neucha, Russo One) и изображения WebP.

## Локальный запуск

Нужен Node.js 22.12+ (в CI используется Node 24).

```bash
npm ci
npm run dev
```

Vite откроет `http://localhost:5173/`.

### Команды

```bash
npm run dev       # dev-сервер с HMR
npm run build     # production-сборка в dist/
npm run preview   # локальный просмотр собранного dist/
```

## Структура

```text
.
├── .github/workflows/deploy.yml   # сборка и публикация на GitHub Pages
├── public/                        # копируется в dist как есть
│   ├── CNAME                      # purrmeow.ink
│   ├── favicon.svg / favicon.ico
│   ├── og-image.jpg
│   ├── robots.txt
│   ├── sitemap.xml
│   ├── humans.txt
│   ├── fonts/                     # OFL.txt (woff2 собираются из src/assets)
│   └── images/
│       ├── tattoos/               # работы (WebP, 2 размера)
│       ├── sketches/              # эскизы и примеры
│       └── decorative/            # логотип
├── src/
│   ├── main.js                    # точка входа: CSS + скрипты
│   ├── styles/style.css
│   ├── assets/                    # woff2 и фон, Vite хеширует
│   └── scripts/
│       ├── main.js                # лайтбокс, счётчик, пасхалки
│       └── announcements.js       # доска объявлений + автоархив
├── index.html
├── vite.config.js
├── package.json
├── source/telegram/               # оригиналы фото и текстов постов
├── docs/                          # превью для README
└── README.md
```

`source/telegram/` — исходники из публичного канала: `posts.json` с текстами, датами и ссылками, `photos/<пост>_<номер>.jpg` и аватар канала. На сайте используются только оптимизированные WebP из `public/images`.

## Публикация

Workflow `.github/workflows/deploy.yml` запускается на каждый push в `main` и вручную через **Actions → Deploy to GitHub Pages → Run workflow**.

Что делает workflow:

1. `actions/checkout@v7` — забирает код.
2. `actions/setup-node@v7` — Node.js 24 с кэшем npm.
3. `npm ci` — чистая установка по `package-lock.json`.
4. `actions/configure-pages@v6` — настройка Pages.
5. `npm run build` — сборка Vite.
6. Проверка `dist/index.html`, `CNAME`, `sitemap.xml`, `robots.txt`, `og-image.jpg`, `favicon.svg`.
7. `actions/upload-pages-artifact@v5` — артефакт `dist`.
8. `actions/deploy-pages@v5` — публикация через официальный Pages deployment.

В настройках репозитория: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Vite собирает проект с `base: "./"`: один и тот же `dist` работает и в подкаталоге `/purrmeow-tattoos/` на github.io, и в корне `https://purrmeow.ink/`. Canonical, Open Graph и sitemap при этом остаются абсолютными на основном домене.

Права workflow: `contents: read`, `pages: write`, `id-token: write`. Concurrency-группа `pages` не даёт параллельным запускам перезаписывать публикацию.

## Домен

Заявленный основной домен — `purrmeow.ink`, дополнительный — `www.purrmeow.ink`. Файл `public/CNAME` содержит `purrmeow.ink` и попадает в `dist`.

**Важно:** на момент подготовки сайта домен `purrmeow.ink` не зарегистрирован и не делегирован: RDAP отдаёт 404, публичные DNS — NXDOMAIN. Поэтому Custom domain в GitHub Pages не включён: при включении без DNS сайт перестал бы открываться по рабочему адресу `dmitrylelee.github.io/purrmeow-tattoos/`. CNAME в сборке уже готов.

После покупки домена:

1. В DNS регистратора для apex `purrmeow.ink`:

   ```text
   A     185.199.108.153
   A     185.199.109.153
   A     185.199.110.153
   A     185.199.111.153
   AAAA  2606:50c0:8000::153
   AAAA  2606:50c0:8001::153
   AAAA  2606:50c0:8002::153
   AAAA  2606:50c0:8003::153
   ```

   Для `www`:

   ```text
   CNAME  dmitrylelee.github.io
   ```

2. Дождаться проверки DNS и включить домен в **Settings → Pages → Custom domain** (или через API):

   ```bash
   gh api --method PUT repos/DmitryLeLeE/purrmeow-tattoos/pages \
     -f cname=purrmeow.ink -F https_enforced=true
   ```

3. Дождаться выпуска сертификата и включить **Enforce HTTPS**, если он не включился сразу.

4. После переезда на домен проверить canonical/OG/sitemap — они уже указывают на `https://purrmeow.ink/`.

Регистратор и DNS-записи этим проектом не изменяются. Пока домен не готов, рабочая публикация доступна по адресу GitHub Pages.

## Обновление сайта

1. Измените контент в `index.html`, стили в `src/styles/style.css`, поведение в `src/scripts/`.
2. Новые объявления — в массиве `ANNOUNCEMENTS` в `src/scripts/announcements.js`. Просроченные `until` и записи с `archive: true` уходят в «архив» автоматически.
3. Новые фото положите в `public/images/tattoos` или `public/images/sketches` в двух размерах (`name.webp` и `name-sm.webp`), добавьте `srcset` в разметку.
4. Проверьте `npm run build`, закоммитьте и запушьте в `main` — workflow задеплоит сам.

```bash
npm ci
npm run build
git add .
git commit -m "content: update works"
git push origin main
```

## SEO и качество

* Title, description, canonical, Open Graph, Twitter Card, favicon, sitemap, robots.
* Один `h1`, иерархия `h2`/`h3`, alt у всех изображений.
* JSON-LD `WebSite` + `Person` без адресов, рейтингов и цен.
* `prefers-reduced-motion`, клавиатурная навигация в лайтбоксе, тап-таргеты от 44 px.
* Сборка проверялась `npm run build` и браузерным тестом на 1440×900 и 390×844.

## Достоверность контента

В галерее «работы» — только фотографии татуировок, которые мастер явно выполняла
на клиентах (по тексту поста). Эскизы на бумаге и примеры расположения эскизов на
теле (мокапы) вынесены в раздел «эскизы» с пометками `эскиз` / `пример · мокап` и
не выдаются за готовые работы. Спорные изображения без подтверждения типа в
публичную галерею не включены. Цены, даты и условия берутся только из публикаций
автора; просроченные объявления помечаются архивом.

## Права и лицензия

Код проекта не публикуется под открытой лицензией (UNLICENSED). Фотографии работ, эскизов и логотип принадлежат мастеру; они взяты из публичного Telegram-канала и используются на сайте мастера. Оригиналы — в `source/telegram/`.

Шрифты Caveat, Neucha и Russo One распространяются по SIL Open Font License 1.1 — текст в `public/fonts/OFL.txt`.
