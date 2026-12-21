/**
 * Rules for a Polish-only translation change (see docs/POLISH-TRANSLATION-WORKFLOW.md).
 * Pure functions, shared by scripts/i18n/polish-check.mjs and its unit test.
 */

/** Files a Polish translator may change. Everything else is refused. */
export const POLISH_PATHS = [
  /^data\/i18n\/pl\/[a-z-]+\.pl\.json$/,
  /^src\/lib\/i18n\/catalogs\/pl\.json$/,
  /^i18n\/pl-suggestions\.md$/,
];

export const isPolishPath = (file) => POLISH_PATHS.some((re) => re.test(file));

/** Fields that identify or link things: never translated, never changed. */
const LOCKED_FIELDS = new Set([
  "id", "slug", "src", "href", "url", "image", "images", "icon", "type", "order",
  "citySlug", "attractionId", "tourSlug", "coordinates", "variantId", "listingUrl",
]);

/** `{0}`, `{name}` and the argument names of ICU plural/select blocks. */
export function placeholders(text) {
  const names = [];
  for (const m of text.matchAll(/\{\s*([A-Za-z0-9_]+)\s*(?:[,}])/g)) names.push(m[1]);
  return [...new Set(names)].sort();
}

/** Opening and closing tag names, e.g. ["/b", "b"]. */
export function tags(text) {
  return [...text.matchAll(/<\s*(\/?[A-Za-z][A-Za-z0-9-]*)/g)].map((m) => m[1].toLowerCase()).sort();
}

const urls = (text) => [...text.matchAll(/https?:\/\/[^\s"')]+/g)].map((m) => m[0]).sort();
/** Amounts and clock times ("€48", "120 EUR", "07:10"): commercial facts, not wording. */
const facts = (text) =>
  [...text.matchAll(/€\s?\d+(?:[.,]\d+)?|\d+(?:[.,]\d+)?\s?(?:€|EUR|PLN|zł|%)|\b\d{1,2}:\d{2}\b/g)].map((m) => m[0].replace(/\s/g, "")).sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const DANGEROUS = /<\s*(script|iframe|object|embed|style)\b|javascript:|on[a-z]+\s*=/i;

/**
 * Compares a Polish JSON file before and after a change. Only the wording of
 * existing texts may change: same keys, same shape, locked fields untouched,
 * placeholders, tags and links kept, nothing executable added.
 * Returns a list of problems, empty when the change is acceptable.
 */
export function comparePolishJson(base, head, file = "file") {
  const problems = [];
  const walk = (a, b, at, field) => {
    if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) || (a === null) !== (b === null)) {
      problems.push(`${file} ${at}: the type changed`);
      return;
    }
    if (Array.isArray(a)) {
      if (a.length !== b.length) problems.push(`${file} ${at}: items were added or removed`);
      a.forEach((item, i) => i < b.length && walk(item, b[i], `${at}[${i}]`, field));
      return;
    }
    if (a && typeof a === "object") {
      const ka = Object.keys(a).sort();
      const kb = Object.keys(b).sort();
      for (const k of kb) if (!(k in a)) problems.push(`${file} ${at}.${k}: new key (only existing texts may be edited)`);
      for (const k of ka) {
        if (!(k in b)) problems.push(`${file} ${at}.${k}: key removed`);
        else walk(a[k], b[k], `${at}.${k}`, k);
      }
      return;
    }
    if (typeof a !== "string") {
      if (a !== b) problems.push(`${file} ${at}: only texts may change`);
      return;
    }
    if (a === b) return;
    if (LOCKED_FIELDS.has(field)) problems.push(`${file} ${at}: "${field}" is not a text and must not change`);
    if (!b.trim()) problems.push(`${file} ${at}: text is empty`);
    if (!same(placeholders(a), placeholders(b))) problems.push(`${file} ${at}: placeholders changed (${placeholders(a).join(", ") || "none"} expected)`);
    if (!same(tags(a), tags(b))) problems.push(`${file} ${at}: markup tags changed`);
    if (!same(urls(a), urls(b))) problems.push(`${file} ${at}: links changed`);
    if (!same(facts(a), facts(b))) problems.push(`${file} ${at}: a price, percentage or time changed`);
    if (DANGEROUS.test(b) && !DANGEROUS.test(a)) problems.push(`${file} ${at}: executable markup is not allowed`);
    if (b.length > a.length * 3 + 200) problems.push(`${file} ${at}: text is far longer than before; check it is a translation`);
  };
  walk(base, head, "$", "");
  return problems;
}
