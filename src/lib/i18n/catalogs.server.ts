// Server-only: imported by the locale layout and the data layer. Client code
// receives the catalogue of its own page's language as a prop (LocaleProvider).
import bs from "./catalogs/bs.json";
import de from "./catalogs/de.json";
import fr from "./catalogs/fr.json";
import it from "./catalogs/it.json";
import pl from "./catalogs/pl.json";
import type { ActiveLocale } from "@/config/locales";
import { registerCatalog, type Catalog } from "./catalog";
import "./dataCatalogs.server";

const UI_CATALOGS: Record<Exclude<ActiveLocale, "en">, Catalog> = { pl, fr, de, it, bs };

for (const [locale, catalog] of Object.entries(UI_CATALOGS)) registerCatalog(locale, catalog);

/** The UI catalogue of one language (null for English, the source). */
export function getUiCatalog(locale: ActiveLocale): Catalog | null {
  return locale === "en" ? null : UI_CATALOGS[locale];
}
