#!/usr/bin/env node
/**
 * Translation catalogue tooling.
 *
 *   node scripts/i18n/catalogs.mjs status
 *       Coverage of every catalogue against i18n/source.*.json.
 *   node scripts/i18n/catalogs.mjs pending <locales> [--chars N] [--skip N]
 *       Prints the next texts that one of the locales still lacks (in source
 *       order, UI first, then data), as JSON lines for the translator.
 *       <locales> is a comma list, e.g. fr,de,it,bs or pl.
 *   node scripts/i18n/catalogs.mjs merge <locales> <file...>
 *       Merges translation files into the catalogues. A file maps a key to one
 *       string (one locale) or to an array in the order of <locales>. Each
 *       translation is checked against its English source: same placeholders,
 *       same tags, a valid plural/select shape. Nothing is written if any fails.
 *   node scripts/i18n/catalogs.mjs prune
 *       Drops catalogue keys whose source text no longer exists.
 *
 * Catalogues: src/lib/i18n/catalogs/<locale>.json (UI, sent to the browser)
 * and data/i18n/<locale>/text.<locale>.json (catalogue data, server only).
 * Polish has only a UI catalogue, for texts written without inline Polish.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (rel) => JSON.parse(readFileSync(path.join(ROOT, rel), "utf8"));
const LOCALES = ["pl", "fr", "de", "it", "bs"];
const DATA_LOCALES = ["fr", "de", "it", "bs"];

const source = { ui: read("i18n/source.ui.json"), data: read("i18n/source.data.json") };
const uiFile = (l) => `src/lib/i18n/catalogs/${l}.json`;
const dataFile = (l) => `data/i18n/${l}/text.${l}.json`;

function load(locale) {
  return {
    ui: read(uiFile(locale)),
    data: DATA_LOCALES.includes(locale) ? read(dataFile(locale)) : null,
  };
}

/** The keys a locale must hold, per store. */
function required(locale) {
  if (locale === "pl") {
    return { ui: Object.keys(source.ui).filter((k) => !source.ui[k].pl), data: [] };
  }
  return { ui: Object.keys(source.ui), data: Object.keys(source.data).filter((k) => !(k in source.ui)) };
}

const sortKeys = (obj, order) => {
  const out = {};
  for (const k of order) if (k in obj) out[k] = obj[k];
  for (const k of Object.keys(obj)) if (!(k in out)) out[k] = obj[k];
  return out;
};

function save(locale, cat) {
  writeFileSync(path.join(ROOT, uiFile(locale)), JSON.stringify(sortKeys(cat.ui, Object.keys(source.ui)), null, 1) + "\n");
  if (cat.data) {
    writeFileSync(path.join(ROOT, dataFile(locale)), JSON.stringify(sortKeys(cat.data, Object.keys(source.data)), null, 1) + "\n");
  }
}

// ── validation ───────────────────────────────────────────────────────────────
function readGroup(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}" && --depth === 0) return { inner: text.slice(open + 1, i), end: i + 1 };
  }
  return null;
}

/** Argument names of a template: {0}, {name}, and those inside plural/select cases. */
function placeholders(text, out = new Set()) {
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== "{") continue;
    const group = readGroup(text, i);
    if (!group) break;
    const simple = /^\s*([A-Za-z0-9_]+)\s*$/.exec(group.inner);
    const complex = /^\s*([A-Za-z0-9_]+)\s*,\s*(plural|select)\s*,([\s\S]*)$/.exec(group.inner);
    if (simple) out.add(simple[1]);
    else if (complex) {
      out.add(complex[1]);
      const body = complex[3];
      for (let j = 0; j < body.length; j++) {
        if (body[j] !== "{") continue;
        const c = readGroup(body, j);
        if (!c) break;
        placeholders(c.inner, out);
        j = c.end - 1;
      }
    }
    i = group.end - 1;
  }
  return [...out].sort();
}
const tags = (text) => [...text.matchAll(/<\/?([a-z0-9]+)>/g)].map((m) => m[0]).sort();

function braceBalanced(text) {
  let depth = 0;
  for (const ch of text) {
    if (ch === "{") depth++;
    else if (ch === "}") depth--;
    if (depth < 0) return false;
  }
  return depth === 0;
}

function checkTranslation(key, en, value, locale, fn) {
  const problems = [];
  if (typeof value !== "string" || value.trim() === "") return ["empty"];
  if (!braceBalanced(value)) problems.push("unbalanced braces");
  // Function templates take {0}, {1}...; the English "source" is a name.
  if (!fn) {
    const a = placeholders(en);
    const b = placeholders(value);
    if (a.join() !== b.join()) problems.push(`placeholders ${a.join(",")} vs ${b.join(",")}`);
    if (tags(en).join() !== tags(value).join()) problems.push(`tags ${tags(en).join("")} vs ${tags(value).join("")}`);
    if (/\{\s*\d+\s*,\s*plural/.test(en) && !/\{\s*\d+\s*,\s*plural/.test(value) && /#/.test(en)) {
      problems.push("plural form lost");
    }
  } else if (!/\{\d+/.test(value) && /\$\{/.test(fn)) {
    problems.push("template without {0} placeholders");
  }
  return problems.map((p) => `${locale} ${key}: ${p}`);
}

// ── commands ─────────────────────────────────────────────────────────────────
const [command, ...args] = process.argv.slice(2);

if (command === "status") {
  for (const locale of LOCALES) {
    const cat = load(locale);
    const need = required(locale);
    const missUi = need.ui.filter((k) => !(k in cat.ui));
    const missData = need.data.filter((k) => !(k in (cat.data ?? {})));
    const chars = (keys, store) => keys.reduce((n, k) => n + source[store][k].en.length, 0);
    console.log(
      `${locale}: ui ${need.ui.length - missUi.length}/${need.ui.length} (missing ${chars(missUi, "ui")} chars)` +
        (cat.data ? `, data ${need.data.length - missData.length}/${need.data.length} (missing ${chars(missData, "data")} chars)` : ""),
    );
  }
} else if (command === "pending") {
  const locales = args[0].split(",");
  const charsAt = args.indexOf("--chars");
  const skipAt = args.indexOf("--skip");
  const limit = charsAt >= 0 ? Number(args[charsAt + 1]) : 8000;
  let skip = skipAt >= 0 ? Number(args[skipAt + 1]) : 0;
  const cats = Object.fromEntries(locales.map((l) => [l, load(l)]));
  let used = 0;
  let count = 0;
  for (const store of ["ui", "data"]) {
    const keys = new Set(locales.flatMap((l) => required(l)[store]));
    for (const key of Object.keys(source[store])) {
      if (!keys.has(key)) continue;
      const missing = locales.some((l) => !(key in (store === "ui" ? cats[l].ui : (cats[l].data ?? {}))));
      if (!missing) continue;
      if (skip > 0) {
        skip--;
        continue;
      }
      const entry = source[store][key];
      if (used > 0 && used + entry.en.length > limit) {
        console.error(`(${count} texts, ${used} chars; more pending)`);
        process.exit(0);
      }
      console.log(JSON.stringify(entry.fn ? { k: key, s: store, fn: entry.fn } : { k: key, s: store, en: entry.en }));
      used += entry.en.length;
      count++;
    }
  }
  console.error(`(${count} texts, ${used} chars; nothing more pending)`);
} else if (command === "merge") {
  const locales = args[0].split(",");
  const files = args.slice(1);
  const cats = Object.fromEntries(locales.map((l) => [l, load(l)]));
  const problems = [];
  let merged = 0;
  for (const file of files) {
    const entries = JSON.parse(readFileSync(file, "utf8"));
    for (const [key, raw] of Object.entries(entries)) {
      const values = Array.isArray(raw) ? raw : [raw];
      if (values.length !== locales.length) {
        problems.push(`${file} ${key}: ${values.length} values for ${locales.length} locales`);
        continue;
      }
      const inUi = key in source.ui;
      const inData = key in source.data;
      if (!inUi && !inData) {
        problems.push(`${file} ${key}: unknown key`);
        continue;
      }
      const entry = source.ui[key] ?? source.data[key];
      locales.forEach((locale, i) => {
        const value = values[i];
        problems.push(...checkTranslation(key, entry.en, value, locale, entry.fn));
        if (inUi) cats[locale].ui[key] = value;
        if (inData && cats[locale].data) cats[locale].data[key] = value;
      });
      merged++;
    }
  }
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    console.error(`${problems.length} problem(s); nothing written.`);
    process.exit(1);
  }
  for (const locale of locales) save(locale, cats[locale]);
  console.log(`merged ${merged} keys into ${locales.join(", ")}`);
} else if (command === "prune") {
  for (const locale of LOCALES) {
    const cat = load(locale);
    const before = Object.keys(cat.ui).length + Object.keys(cat.data ?? {}).length;
    cat.ui = Object.fromEntries(Object.entries(cat.ui).filter(([k]) => k in source.ui));
    if (cat.data) cat.data = Object.fromEntries(Object.entries(cat.data).filter(([k]) => k in source.data));
    save(locale, cat);
    const after = Object.keys(cat.ui).length + Object.keys(cat.data ?? {}).length;
    console.log(`${locale}: removed ${before - after}`);
  }
} else {
  console.error("usage: catalogs.mjs status | pending <locales> | merge <locales> <files...> | prune");
  process.exit(2);
}
