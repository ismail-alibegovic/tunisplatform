// Server-only: catalogue data (excursions, destinations, collections, media) in
// the languages that have a text catalogue rather than a hand-written overlay.
// Imported statically: a path built at runtime made the bundler trace the whole
// project into every server function.
import bs from "../../../data/i18n/bs/text.bs.json";
import de from "../../../data/i18n/de/text.de.json";
import fr from "../../../data/i18n/fr/text.fr.json";
import it from "../../../data/i18n/it/text.it.json";
import type { ActiveLocale } from "@/config/locales";
import { dataCatalogName, getRegisteredCatalog, recordMiss, registerCatalog, textKey, type Catalog } from "./catalog";
import type { TextFn } from "./dataText";

const DATA_CATALOGS: Partial<Record<ActiveLocale, Catalog>> = { fr, de, it, bs };

// Server-side `pickLocalized` (attractions, guides, circuits) reads these too.
for (const [locale, catalog] of Object.entries(DATA_CATALOGS)) {
  registerCatalog(dataCatalogName(locale), catalog);
}

/**
 * Whether this language's catalogue data comes from a text catalogue (read
 * through the registry, so tooling can register a catalogue of its own).
 */
export const hasDataCatalog = (locale: ActiveLocale) => getRegisteredCatalog(dataCatalogName(locale)) !== undefined;

/** Translates one catalogue text, falling back to English. */
export function dataTextFn(locale: ActiveLocale): TextFn {
  const catalog = getRegisteredCatalog(dataCatalogName(locale));
  if (!catalog) return (s) => s;
  return (s) => {
    if (!s) return s;
    const key = textKey(s);
    const hit = catalog[key];
    if (hit !== undefined) return hit;
    recordMiss(locale, key, s, "data");
    return s;
  };
}
