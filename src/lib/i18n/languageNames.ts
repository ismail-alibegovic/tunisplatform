import { LOCALE_REGISTRY, type ActiveLocale } from "@/config/locales";

/** English language names used in the data, with their ISO 639-1 codes. */
const CODES: Record<string, string> = {
  english: "en",
  french: "fr",
  german: "de",
  polish: "pl",
  italian: "it",
  spanish: "es",
  arabic: "ar",
  bosnian: "bs",
  serbian: "sr",
  croatian: "hr",
  russian: "ru",
};

const cache = new Map<string, Intl.DisplayNames>();

/**
 * A language's name in the page's language ("German" -> "Allemand" in French),
 * from the browser's own Intl data, or null when the name is not recognised.
 */
export function languageName(english: string, locale: ActiveLocale): string | null {
  const code = CODES[english.trim().toLowerCase()];
  if (!code) return null;
  const tag = LOCALE_REGISTRY[locale].intlLocale;
  let names = cache.get(tag);
  if (!names) {
    try {
      names = new Intl.DisplayNames([tag], { type: "language" });
    } catch {
      return null;
    }
    cache.set(tag, names);
  }
  const name = names.of(code);
  if (!name || name === code) return null;
  return name.charAt(0).toLocaleUpperCase(tag) + name.slice(1);
}
