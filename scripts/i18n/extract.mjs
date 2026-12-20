#!/usr/bin/env node
/**
 * Lists every English source text the site translates, in two stores:
 *
 *   i18n/source.ui.json    texts in the code: tx() calls, <RichText>, { en, pl }
 *                          literals, /* i18n-source *\/ objects, the copy modules
 *                          (strings and function templates), the package and
 *                          country data the browser imports. Shipped to the
 *                          browser as the page language's UI catalogue.
 *   i18n/source.data.json  catalogue data: excursions, circuits, destinations,
 *                          collections, media, FAQs, attractions, guides. Read
 *                          on the server only.
 *
 * Each entry is keyed by textKey(english) and records the English text, whether
 * Polish is written inline (so the Polish catalogue does not need it) and, for a
 * function-valued copy entry, its source code (the translator writes a {0}
 * template for it).
 *
 * Two passes, so neither can miss what the other sees:
 *   1. static: the TypeScript AST of src/ (calls and literals);
 *   2. runtime: the copy getters and data loaders run for a placeholder language
 *      with an empty catalogue, and every text they ask for is recorded.
 *
 * Usage: node scripts/i18n/extract.mjs [--check]
 *   --check  exits 1 when the committed source files are out of date.
 */
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
const ts = require("typescript");
const { createJiti } = require("jiti");

const check = process.argv.includes("--check");
const LOCALE_KEYS = new Set(["en", "pl", "fr", "de", "it", "bs", "sr", "ar"]);
const PLACEHOLDER = "zz";
// Kept in step with CODE_KEY in src/lib/i18n/catalog.ts.
const CODE_KEY = /^(?:id|ids|slug|href|places|recommendedSeasons|icon|tone|kind|photoId)$|(?:Id|Ids|Slug|Href|Url)$/;

// ── shared helpers (kept in step with src/lib/i18n/catalog.ts) ──────────────
function textKey(text) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

function isTranslatable(value) {
  if (!/\p{L}/u.test(value)) return false;
  if (/^(?:https?:|mailto:|tel:)/.test(value) || /^[/#]\S*$/.test(value)) return false;
  if (/^[a-z0-9]+(?:[-_.:/][a-z0-9]+)+$/.test(value)) return false;
  if (/^[A-Z0-9]+(?:_[A-Z0-9]+)+$/.test(value)) return false;
  return true;
}

/** key -> { en, pl: boolean (Polish inline everywhere), fn?, files: Set } */
const stores = { ui: new Map(), data: new Map() };

function add(store, en, { pl = false, fn, file, key } = {}) {
  if (typeof en !== "string" || !isTranslatable(en)) return;
  const k = key ?? textKey(en);
  const map = stores[store];
  const entry = map.get(k);
  if (entry) {
    entry.pl = entry.pl && pl;
    if (file) entry.files.add(file);
    if (fn && !entry.fn) entry.fn = fn;
  } else {
    map.set(k, { en, pl, fn, files: new Set(file ? [file] : []) });
  }
}

// ── 1. static pass over src/ ────────────────────────────────────────────────
function walkDir(dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    if (name === "node_modules" || name === "__tests__") continue;
    if (statSync(full).isDirectory()) walkDir(full, out);
    else if (/\.(ts|tsx)$/.test(name) && !/\.(test|spec)\.tsx?$/.test(name) && !name.endsWith(".d.ts")) out.push(full);
  }
  return out;
}

const literalText = (node) =>
  node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : undefined;

const propName = (prop) => {
  if (!prop.name) return undefined;
  if (ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)) return prop.name.text;
  return undefined;
};

/** Every string leaf of an expression (object values, array items), not keys. */
function stringLeaves(node, out = []) {
  if (!node) return out;
  const text = literalText(node);
  if (text !== undefined) {
    out.push(text);
    return out;
  }
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression?.(node)) {
    return stringLeaves(node.expression, out);
  }
  if (ts.isArrayLiteralExpression(node)) {
    for (const el of node.elements) stringLeaves(el, out);
  } else if (ts.isObjectLiteralExpression(node)) {
    for (const prop of node.properties) {
      if (ts.isPropertyAssignment(prop) && !CODE_KEY.test(propName(prop) ?? "")) stringLeaves(prop.initializer, out);
    }
  } else if (ts.isConditionalExpression(node)) {
    stringLeaves(node.whenTrue, out);
    stringLeaves(node.whenFalse, out);
  }
  return out;
}

function hasSourceMarker(node, sourceText) {
  // A comment on the same line as the `=` counts as trailing trivia of that token.
  const ranges = [
    ...(ts.getLeadingCommentRanges(sourceText, node.pos) ?? []),
    ...(ts.getTrailingCommentRanges(sourceText, node.pos) ?? []),
  ];
  return ranges.some((r) => sourceText.slice(r.pos, r.end).includes("i18n-source"));
}

const warnings = [];

function staticPass() {
  for (const file of walkDir(path.join(ROOT, "src"))) {
    const rel = path.relative(ROOT, file);
    if (rel.startsWith("src/lib/i18n/catalog")) continue;
    const text = readFileSync(file, "utf8");
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

    const visit = (node) => {
      // tx(locale, "English", "Polish"?, ...args)
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "tx") {
        const en = literalText(node.arguments[1]);
        const plArg = node.arguments[2];
        const pl = plArg !== undefined && literalText(plArg) !== undefined;
        if (en !== undefined) add("ui", en, { pl, file: rel });
        else if (node.arguments[1]) warnings.push(`${rel}: tx() with a non-literal English text`);
      }
      // <RichText en="..." pl="..." />
      if ((ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) && node.tagName.getText(sf) === "RichText") {
        const attrs = {};
        for (const attr of node.attributes.properties) {
          if (!ts.isJsxAttribute(attr) || !attr.initializer) continue;
          const name = attr.name.getText(sf);
          let value = attr.initializer;
          if (ts.isJsxExpression(value)) value = value.expression;
          attrs[name] = literalText(value);
        }
        if (attrs.en) add("ui", attrs.en, { pl: attrs.pl !== undefined, file: rel });
      }
      // { en: ..., pl: ... } literals
      if (ts.isObjectLiteralExpression(node)) {
        const props = node.properties.filter(ts.isPropertyAssignment);
        const names = props.map(propName);
        if (names.includes("en") && names.every((n) => n && LOCALE_KEYS.has(n)) && props.length === node.properties.length) {
          const enProp = props[names.indexOf("en")];
          const leaves = stringLeaves(enProp.initializer).filter((s) => !/^[a-z]{2}(?:-[A-Z]{2})?$/.test(s));
          for (const s of leaves) add("ui", s, { pl: names.includes("pl"), file: rel });
        }
      }
      // /* i18n-source */ objects and arrays
      if ((ts.isObjectLiteralExpression(node) || ts.isArrayLiteralExpression(node)) && hasSourceMarker(node, text)) {
        // Polish for these comes from the editorial overlays (data/i18n/pl).
      for (const s of stringLeaves(node)) add("ui", s, { pl: true, file: rel });
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }
}

// ── 2. runtime pass ─────────────────────────────────────────────────────────
async function runtimePass() {
  const jiti = createJiti(import.meta.url, {
    alias: { "@": path.join(ROOT, "src") },
    jsx: true,
    moduleCache: true,
    interopDefault: true,
  });
  const load = (p) => jiti.import(path.join(ROOT, p));

  const catalog = await load("src/lib/i18n/catalog.ts");
  let currentStore = "ui";
  globalThis[catalog.RECORDER_KEY] = ({ locale, key, source, store }) => {
    if (locale !== PLACEHOLDER) return;
    const target = store === "data" ? currentStore : "ui";
    if (source.startsWith("ƒ ")) {
      const newline = source.indexOf("\n");
      const name = source.slice(0, newline);
      add(target, name, { key, pl: true, fn: source.slice(newline + 1), file: "runtime" });
    } else {
      // Copy modules carry their Polish inline; Polish data has overlays.
      add(target, source, { key, pl: true, file: "runtime" });
    }
  };
  catalog.registerCatalog(PLACEHOLDER, {});

  // Copy modules: every getter walks its whole English object.
  const getters = [
    ["src/lib/i18n/index.ts", "getMessages"],
    ["src/lib/i18n/site.ts", "getSiteCopy"],
    ["src/lib/i18n/checkoutCopy.ts", "getCheckoutCopy"],
    ["src/lib/i18n/journeys.ts", "getJourneysCopy"],
    ["src/lib/i18n/discover.ts", "getDiscoverCopy"],
    ["src/lib/i18n/packages.ts", "getPackagesCopy"],
    ["src/lib/i18n/pages.ts", "getPageCopy"],
    ["src/lib/i18n/circuitPlan.ts", "getCircuitPlanCopy"],
    ["src/lib/i18n/guideContent.ts", "getGuideTopics"],
    ["src/lib/i18n/places.ts", "getPlacesCopy"],
    ["src/lib/i18n/tripBuilderCopy.ts", "getTripBuilderCopy"],
    ["src/app/[lang]/experiences/categoryEditorial.ts", "getCategoryEditorialMap"],
  ];
  for (const [file, name] of getters) {
    const mod = await load(file);
    if (typeof mod[name] !== "function") throw new Error(`${file} has no ${name}()`);
    mod[name](PLACEHOLDER);
  }

  // Data the browser imports: packages and countries (UI store).
  const packages = JSON.parse(readFileSync(path.join(ROOT, "data/packages.json"), "utf8"));
  for (const pkg of packages.packages ?? packages) {
    for (const field of ["title", "summary"]) if (pkg[field]?.en) add("ui", pkg[field].en, { pl: !!pkg[field].pl, file: "data/packages.json" });
  }
  const countries = JSON.parse(readFileSync(path.join(ROOT, "data/countries.json"), "utf8"));
  for (const c of countries.countries ?? countries) {
    for (const field of ["name", "tagline"]) if (typeof c[field] === "string") add("ui", c[field], { pl: true, file: "data/countries.json" });
  }

  // Catalogue data (data store), through the real loaders.
  currentStore = "data";
  catalog.registerCatalog(catalog.dataCatalogName(PLACEHOLDER), {});
  const localize = await load("src/lib/localizeData.ts");
  const tours = await localize.getLocalizedTours(PLACEHOLDER);
  await localize.getLocalizedCircuits(PLACEHOLDER);
  for (const tour of tours) await localize.getLocalizedTourFaqs(tour.slug, PLACEHOLDER);
  const circuitSlugs = (await localize.getLocalizedCircuits(PLACEHOLDER)).map((t) => t.slug);
  for (const slug of circuitSlugs) await localize.getLocalizedTourFaqs(slug, PLACEHOLDER);
  await localize.getLocalizedDestinations(PLACEHOLDER);
  await localize.getLocalizedCollections(PLACEHOLDER);
  await localize.getLocalizedMediaMap(PLACEHOLDER);

  // Attractions and guides ({ en: {...}, pl: {...} }), read on the server.
  const walkEn = (value, file) => {
    for (const s of stringLeavesOfValue(value)) add("data", s, { pl: true, file });
  };
  const attractions = JSON.parse(readFileSync(path.join(ROOT, "data/attractions.json"), "utf8"));
  for (const a of attractions.attractions ?? attractions) walkEn(a.en, "data/attractions.json");
  const guides = JSON.parse(readFileSync(path.join(ROOT, "data/guides.json"), "utf8"));
  for (const g of guides.guides ?? guides) walkEn(g.en, "data/guides.json");
  delete globalThis[catalog.RECORDER_KEY];
}

function stringLeavesOfValue(value, out = []) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => stringLeavesOfValue(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => stringLeavesOfValue(v, out));
  return out;
}

// ── output ──────────────────────────────────────────────────────────────────
// Kept in the order the texts were found (file by file, product by product), so
// translators read them in context.
function serialize(map) {
  const obj = {};
  for (const [key, entry] of map) {
    obj[key] = { en: entry.en, ...(entry.pl ? { pl: true } : {}), ...(entry.fn ? { fn: entry.fn } : {}) };
  }
  return JSON.stringify(obj, null, 1) + "\n";
}

staticPass();
await runtimePass();

// A text in both stores is translated once: the UI copy serves both.
mkdirSync(path.join(ROOT, "i18n"), { recursive: true });
const outputs = {
  "i18n/source.ui.json": serialize(stores.ui),
  "i18n/source.data.json": serialize(stores.data),
};
let stale = false;
for (const [rel, content] of Object.entries(outputs)) {
  const full = path.join(ROOT, rel);
  let current = "";
  try {
    current = readFileSync(full, "utf8");
  } catch {}
  if (current !== content) {
    stale = true;
    if (!check) writeFileSync(full, content);
  }
}
const chars = (map) => [...map.values()].reduce((n, e) => n + e.en.length, 0);
console.log(
  `ui: ${stores.ui.size} texts (${chars(stores.ui)} chars, ${[...stores.ui.values()].filter((e) => e.fn).length} templates); ` +
    `data: ${stores.data.size} texts (${chars(stores.data)} chars)`,
);
for (const w of warnings) console.warn("warning:", w);
if (check && stale) {
  console.error("i18n/source.*.json is out of date: run node scripts/i18n/extract.mjs");
  process.exit(1);
}
