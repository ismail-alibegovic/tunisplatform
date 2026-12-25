/**
 * Translation catalogues for the languages beyond English.
 *
 * English is the source text and lives in the code. Every other language has a
 * flat catalogue: a key made from the English text (see `textKey`) mapped to the
 * translation. Catalogues are loaded on the server only and handed to the
 * browser for the page's own language (see `LocaleProvider`), so a page never
 * downloads the dictionaries of the other five languages.
 *
 * Templates use positional placeholders: `{0}`, `{1}`, plus ICU-style plural and
 * select forms, e.g. `{0, plural, one {# stop} few {# stops} other {# stops}}`.
 */
import type { ActiveLocale } from "@/config/locales";

export type Catalog = Readonly<Record<string, string>>;

// One registry per JavaScript realm. The server renders React Server Components
// and client components in separate module graphs; a global keeps them in step.
const REGISTRY_KEY = Symbol.for("discoveryourtrip.i18n.catalogs");
type Registry = Map<string, Catalog>;
const registry: Registry = ((globalThis as Record<symbol, unknown>)[REGISTRY_KEY] as Registry | undefined) ??
  ((globalThis as Record<symbol, unknown>)[REGISTRY_KEY] = new Map<string, Catalog>());

export function registerCatalog(locale: string, catalog: Catalog): void {
  if (registry.get(locale) !== catalog) {
    registry.set(locale, catalog);
    localizedCache.delete(locale);
  }
}

export function getRegisteredCatalog(locale: string): Catalog | undefined {
  return registry.get(locale);
}

/** A short, stable key for an English source text (cyrb53, base 36). */
export function textKey(text: string): string {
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

/**
 * Missing-translation recorder. Tooling (scripts/i18n, the e2e completeness
 * crawl) installs a function under this global to list every text a page asked
 * for that its catalogue does not hold; nothing is installed in production.
 */
export const RECORDER_KEY = Symbol.for("discoveryourtrip.i18n.recorder");
export type MissRecorder = (miss: { locale: string; key: string; source: string; store: "ui" | "data" }) => void;

export function recordMiss(locale: string, key: string, source: string, store: "ui" | "data" = "ui"): void {
  const recorder = (globalThis as Record<symbol, unknown>)[RECORDER_KEY] as MissRecorder | undefined;
  if (recorder) recorder({ locale, key, source, store });
}

/** Registry name of a language's server-only data catalogue (see dataCatalogs.server). */
export const dataCatalogName = (locale: string) => `data:${locale}`;

/**
 * The translation of an English text, or undefined when there is none. The
 * "data" store looks in the server-only data catalogue first, then the UI one.
 */
export function lookup(
  locale: string,
  en: string,
  source: string = en,
  store: "ui" | "data" = "ui",
): string | undefined {
  if (locale === "en") return en;
  const key = textKey(en);
  const hit = (store === "data" ? registry.get(dataCatalogName(locale))?.[key] : undefined) ?? registry.get(locale)?.[key];
  if (hit === undefined) recordMiss(locale, key, source, store);
  return hit;
}

const pluralRules = new Map<string, Intl.PluralRules>();
function pluralCategory(locale: string, n: number): string {
  let rules = pluralRules.get(locale);
  if (!rules) {
    rules = new Intl.PluralRules(locale);
    pluralRules.set(locale, rules);
  }
  return rules.select(n);
}

const INTL_TAGS: Record<string, string> = { en: "en-GB", pl: "pl-PL", fr: "fr-FR", de: "de-DE", it: "it-IT", bs: "sr-Latn-BA" };
function formatCount(locale: string, n: number, raw: unknown): string {
  if (!Number.isFinite(n) || Number.isInteger(n)) return String(raw);
  return new Intl.NumberFormat(INTL_TAGS[locale] ?? locale, { useGrouping: false, maximumFractionDigits: 2 }).format(n);
}

/** Reads `{...}` starting at `open`; returns the inner text and the index after `}`. */
function readGroup(text: string, open: number): { inner: string; end: number } | null {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}") {
      depth--;
      if (depth === 0) return { inner: text.slice(open + 1, i), end: i + 1 };
    }
  }
  return null;
}

function parseCases(body: string): Map<string, string> {
  const cases = new Map<string, string>();
  let i = 0;
  while (i < body.length) {
    while (i < body.length && /\s/.test(body[i])) i++;
    const start = i;
    while (i < body.length && body[i] !== "{" && !/\s/.test(body[i])) i++;
    const selector = body.slice(start, i);
    while (i < body.length && /\s/.test(body[i])) i++;
    if (body[i] !== "{") break;
    const group = readGroup(body, i);
    if (!group) break;
    cases.set(selector, group.inner);
    i = group.end;
  }
  return cases;
}

/** Fills a template's placeholders. Unknown placeholders are left as written. */
export function fmt(template: string, args: readonly unknown[], locale: string): string {
  if (!template.includes("{")) return template;
  let out = "";
  let i = 0;
  while (i < template.length) {
    const ch = template[i];
    if (ch !== "{") {
      out += ch;
      i++;
      continue;
    }
    const group = readGroup(template, i);
    const match = group && /^\s*(\d+)\s*(?:,\s*(plural|select)\s*,([\s\S]*))?$/.exec(group.inner);
    if (!group || !match) {
      out += ch;
      i++;
      continue;
    }
    const value = args[Number(match[1])];
    if (!match[2]) {
      out += value === undefined ? `{${group.inner}}` : String(value);
    } else {
      const cases = parseCases(match[3]);
      let chosen: string | undefined;
      if (match[2] === "plural") {
        const n = Number(value);
        chosen = cases.get(`=${n}`) ?? cases.get(pluralCategory(locale, n)) ?? cases.get("other");
        if (chosen !== undefined) chosen = chosen.replace(/#/g, formatCount(locale, n, value));
      } else {
        chosen = cases.get(String(value)) ?? cases.get("other");
      }
      out += chosen === undefined ? "" : fmt(chosen, args, locale);
    }
    i = group.end;
  }
  return out;
}

/**
 * A UI text in the page's language. `en` is the source (and the catalogue key),
 * `pl` the Polish text where it is written inline; other languages come from
 * their catalogue, falling back to English.
 */
export function tx(locale: ActiveLocale | string | undefined, en: string, pl?: string, ...args: unknown[]): string {
  let template: string;
  if (locale === "en" || locale === undefined) template = en;
  else if (locale === "pl" && pl !== undefined) template = pl;
  else template = lookup(locale, en) ?? en;
  return args.length > 0 || template.includes("{") ? fmt(template, args, locale ?? "en") : template;
}

/** The catalogue key of a function-valued copy entry. */
export const fnKey = (namespace: string, path: string) => `ƒ ${namespace}.${path}`;

const localizedCache = new Map<string, WeakMap<object, unknown>>();

type Store = "ui" | "data";

/** Properties of copy objects that hold ids, slugs and links, never text. */
export const CODE_KEY = /^(?:id|ids|slug|href|places|recommendedSeasons|icon|tone|kind|photoId|className|intlLocale|ogLocale|direction)$|(?:Id|Ids|Slug|Href|Url|Class)$/;

/**
 * Whether a string in a copy object is text to translate rather than an id,
 * slug, path, URL or code that happens to sit beside the text.
 */
export function isTranslatable(value: string): boolean {
  if (!/\p{L}/u.test(value)) return false;
  if (/^(?:https?:|mailto:|tel:)/.test(value) || /^[/#]\S*$/.test(value)) return false;
  if (/^[a-z0-9]+(?:[-_.:/][a-z0-9]+)+$/.test(value)) return false;
  if (/^[A-Z0-9]+(?:_[A-Z0-9]+)+$/.test(value)) return false;
  // Locale tags, text direction and two-letter codes ("en_US", "ltr", "EN").
  if (/^(?:ltr|rtl|[a-z]{2}[_-][A-Z]{2}|[A-Z]{2})$/.test(value)) return false;
  // Tailwind class lists ("border-olive/35 bg-olive/10 text-olive").
  if (value.split(/\s+/).every((token) => CLASS_TOKEN.test(token))) return false;
  return true;
}

const CLASS_TOKEN =
  /^(?:[a-z]+:)*-?(?:bg|text|border|rounded|p[xytrbl]?|m[xytrbl]?|flex|grid|gap|w|h|min-w|min-h|max-w|max-h|font|leading|tracking|shadow|ring|opacity|z|top|left|right|bottom|inset|block|inline|hidden|items|justify|self|place|space|divide|from|via|to|fill|stroke)(?:-[\w.\/\[\](),%#-]+|\[[^\]]+\])$/;

function localizeValue(value: unknown, locale: string, namespace: string, path: string, store: Store): unknown {
  if (typeof value === "string") return isTranslatable(value) ? (lookup(locale, value, value, store) ?? value) : value;
  if (typeof value === "function") {
    const key = fnKey(namespace, path);
    const template = lookup(locale, key, `${key}\n${value.toString()}`, store);
    if (template === undefined) return value;
    return (...args: unknown[]) => fmt(template, args, locale);
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => localizeValue(item, locale, namespace, `${path}[${index}]`, store));
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      out[key] = CODE_KEY.test(key) ? item : localizeValue(item, locale, namespace, path ? `${path}.${key}` : key, store);
    }
    return out;
  }
  return value;
}

/**
 * A structured copy object (English source) in another language: every string
 * goes through the catalogue, every function entry through its template.
 * Cached per locale once that locale's catalogue is registered.
 */
export function localizeCopy<T extends object>(
  en: T,
  locale: ActiveLocale | string,
  namespace: string,
  store: Store = "ui",
): T {
  if (locale === "en") return en;
  if (!registry.has(locale) && !(store === "data" && registry.has(dataCatalogName(locale)))) return en;
  const cacheName = store === "data" ? dataCatalogName(locale) : locale;
  let cache = localizedCache.get(cacheName);
  if (!cache) {
    cache = new WeakMap();
    localizedCache.set(cacheName, cache);
  }
  const hit = cache.get(en);
  if (hit) return hit as T;
  const localized = localizeValue(en, locale, namespace, "", store) as T;
  cache.set(en, localized);
  return localized;
}

/** English, the inline Polish copy, or the catalogue translation of English. */
export function pickCopy<T extends object>(locale: ActiveLocale | string, en: T, pl: T, namespace: string): T {
  if (locale === "en") return en;
  if (locale === "pl") return pl;
  return localizeCopy(en, locale, namespace);
}

/**
 * A value written in English and Polish (`{ en, pl }`, as in the attraction,
 * guide, package and circuit data) in the page's language. A value may carry
 * its own text for the language (the server adds it to circuit data before it
 * reaches the browser); otherwise other languages translate the English value
 * through the catalogues: on the server the data catalogue, then the UI one.
 */
export function pickLocalized<T>(value: { en: T; pl?: T }, locale: ActiveLocale | string, namespace = "data"): T {
  const own = (value as Record<string, T | undefined>)[locale];
  if (own !== undefined) return own;
  const en = value.en;
  if (locale === "en" || locale === "pl") return en;
  if (typeof en === "string") return (lookup(locale, en, en, "data") ?? en) as T;
  if (en && typeof en === "object") return localizeCopy(en as object, locale, namespace, "data") as T;
  return en;
}
