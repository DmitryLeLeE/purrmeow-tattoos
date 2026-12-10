import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve, extname } from "node:path";

const DOMAIN = "purrpurrmew.space";
const ORIGIN = `https://${DOMAIN}`;
const OLD_DOMAIN = "purrmeow.ink";
const DIST = resolve(process.argv[2] || "dist");
const errors = [];

function read(rel) {
  try {
    return readFileSync(join(DIST, rel), "utf8");
  } catch (error) {
    errors.push(`${rel}: файл не найден или не читается`);
    return "";
  }
}

function expect(condition, message) {
  if (!condition) errors.push(message);
}

// 1. CNAME — точное совпадение, без BOM и лишних строк
const rawCname = read("CNAME");
if (rawCname.charCodeAt(0) === 0xfeff) {
  errors.push("CNAME: файл начинается с BOM, GitHub Pages ожидает чистый текст");
}
const cname = rawCname.replace(/^\uFEFF/, "").trim();
expect(cname === DOMAIN, `CNAME: ожидается "${DOMAIN}", получено "${cname}"`);

// 2. sitemap.xml — ровно основной URL и никаких старых доменов
const sitemap = read("sitemap.xml");
expect(
  sitemap.includes(`<loc>${ORIGIN}/</loc>`),
  `sitemap.xml: нет <loc>${ORIGIN}/</loc>`
);
expect(!sitemap.includes(OLD_DOMAIN), `sitemap.xml: содержит старый домен ${OLD_DOMAIN}`);

// 3. robots.txt — директива Sitemap на новый домен
const robots = read("robots.txt");
const robotsLines = robots.split(/\r?\n/).map((line) => line.trim());
expect(
  robotsLines.includes(`Sitemap: ${ORIGIN}/sitemap.xml`),
  `robots.txt: ожидается строка "Sitemap: ${ORIGIN}/sitemap.xml"`
);
expect(!robots.includes(OLD_DOMAIN), `robots.txt: содержит старый домен ${OLD_DOMAIN}`);

// 4. index.html — canonical, Open Graph, Twitter, JSON-LD
const html = read("index.html");
const pick = (re, label) => {
  const match = html.match(re);
  if (!match) {
    errors.push(`index.html: не найден ${label}`);
    return "";
  }
  return match[1];
};

const canonical = pick(/<link rel="canonical" href="([^"]+)"/, "canonical");
expect(canonical === `${ORIGIN}/`, `canonical: ожидается ${ORIGIN}/, получено "${canonical}"`);

const ogUrl = pick(/<meta property="og:url" content="([^"]+)"/, "og:url");
expect(ogUrl === `${ORIGIN}/`, `og:url: ожидается ${ORIGIN}/, получено "${ogUrl}"`);

const ogImage = pick(/<meta property="og:image" content="([^"]+)"/, "og:image");
expect(ogImage === `${ORIGIN}/og-image.jpg`, `og:image: ожидается ${ORIGIN}/og-image.jpg, получено "${ogImage}"`);

const ogImageSecure = pick(/<meta property="og:image:secure_url" content="([^"]+)"/, "og:image:secure_url");
expect(
  ogImageSecure === `${ORIGIN}/og-image.jpg`,
  `og:image:secure_url: ожидается ${ORIGIN}/og-image.jpg, получено "${ogImageSecure}"`
);

const twitterImage = pick(/<meta name="twitter:image" content="([^"]+)"/, "twitter:image");
expect(
  twitterImage === `${ORIGIN}/og-image.jpg`,
  `twitter:image: ожидается ${ORIGIN}/og-image.jpg, получено "${twitterImage}"`
);

const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
if (!ldMatch) {
  errors.push("index.html: не найден JSON-LD");
} else {
  try {
    const ld = JSON.parse(ldMatch[1]);
    const graph = Array.isArray(ld["@graph"]) ? ld["@graph"] : [];
    const site = graph.find((node) => node["@type"] === "WebSite");
    const person = graph.find((node) => node["@type"] === "Person");
    expect(site?.url === `${ORIGIN}/`, `JSON-LD WebSite.url: ожидается ${ORIGIN}/`);
    expect(site?.["@id"] === `${ORIGIN}/#website`, `JSON-LD WebSite.@id: ожидается ${ORIGIN}/#website`);
    expect(person?.["@id"] === `${ORIGIN}/#person`, `JSON-LD Person.@id: ожидается ${ORIGIN}/#person`);
    expect(!("image" in (person || {})), "JSON-LD Person.image: не должен использоваться og-image как портрет");
    expect(!JSON.stringify(ld).includes(OLD_DOMAIN), `JSON-LD: содержит старый домен ${OLD_DOMAIN}`);
  } catch (error) {
    errors.push(`JSON-LD: невалидный JSON (${error.message})`);
  }
}

// 5. Ни один текстовый файл сборки не должен упоминать старый домен
const TEXT_EXT = new Set([".html", ".xml", ".txt", ".js", ".css", ".json", ".webmanifest", ".svg"]);
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      walk(full);
    } else if (TEXT_EXT.has(extname(entry).toLowerCase())) {
      const text = readFileSync(full, "utf8");
      if (text.includes(OLD_DOMAIN)) {
        errors.push(`${full.slice(DIST.length + 1)}: содержит старый домен ${OLD_DOMAIN}`);
      }
    }
  }
}
try {
  walk(DIST);
} catch (error) {
  errors.push(`dist: не удалось просканировать (${error.message})`);
}

if (errors.length) {
  console.error("Domain check FAILED:");
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}

console.log(`Domain check OK: ${DOMAIN}`);
