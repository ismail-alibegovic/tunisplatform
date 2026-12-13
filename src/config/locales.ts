export const SUPPORTED_LOCALES = ["en", "pl", "bs", "fr", "de", "it"] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const ACTIVE_LOCALES = ["en", "pl"] as const;

export type ActiveLocale = (typeof ACTIVE_LOCALES)[number];

export const DEFAULT_LOCALE: ActiveLocale = "en";

export const ACTIVE_LOCALE: ActiveLocale = "en";

export const LOCALE_COOKIE_NAME = "adaymore_locale";
export const LEGACY_LOCALE_COOKIE_NAME = "tunaya_locale";
export const LOCALE_STORAGE_KEY = "adaymore_locale_v1";
export const LEGACY_LOCALE_STORAGE_KEY = "tunaya_locale_v1";

export interface LocaleDefinition {
  code: SupportedLocale;
  nativeName: string;
  englishName: string;
  shortLabel: string;
  intlLocale: string;
  ogLocale: string;
  direction: "ltr" | "rtl";
  enabled: boolean;
}

export const LOCALE_REGISTRY: Record<SupportedLocale, LocaleDefinition> = {
  en: {
    code: "en",
    nativeName: "English",
    englishName: "English",
    shortLabel: "EN",
    intlLocale: "en-GB",
    ogLocale: "en_US",
    direction: "ltr",
    enabled: true,
  },
  pl: {
    code: "pl",
    nativeName: "Polski",
    englishName: "Polish",
    shortLabel: "PL",
    intlLocale: "pl-PL",
    ogLocale: "pl_PL",
    direction: "ltr",
    enabled: true,
  },
  bs: {
    code: "bs",
    nativeName: "Bosanski",
    englishName: "Bosnian",
    shortLabel: "BS",
    intlLocale: "bs-BA",
    ogLocale: "bs_BA",
    direction: "ltr",
    enabled: false,
  },
  fr: {
    code: "fr",
    nativeName: "Français",
    englishName: "French",
    shortLabel: "FR",
    intlLocale: "fr-FR",
    ogLocale: "fr_FR",
    direction: "ltr",
    enabled: false,
  },
  de: {
    code: "de",
    nativeName: "Deutsch",
    englishName: "German",
    shortLabel: "DE",
    intlLocale: "de-DE",
    ogLocale: "de_DE",
    direction: "ltr",
    enabled: false,
  },
  it: {
    code: "it",
    nativeName: "Italiano",
    englishName: "Italian",
    shortLabel: "IT",
    intlLocale: "it-IT",
    ogLocale: "it_IT",
    direction: "ltr",
    enabled: false,
  },
};

export function isSupportedLocale(value: string): value is SupportedLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function isActiveLocale(value: string | undefined | null): value is ActiveLocale {
  if (!value) return false;
  return (ACTIVE_LOCALES as readonly string[]).includes(value);
}

/**
 * Resolves the best active locale ('en' | 'pl') from an HTTP Accept-Language header.
 * Respects explicit quality weights (q=...) and defaults safely to 'en'.
 */
export function parseAcceptLanguageLocale(
  headerValue: string | null | undefined,
): ActiveLocale {
  if (!headerValue) return DEFAULT_LOCALE;

  const candidates = headerValue
    .split(",")
    .map((entry, index) => {
      const [rawTag, ...params] = entry.trim().split(";");
      const tag = rawTag.trim().toLowerCase();
      let q = 1;
      for (const param of params) {
        const match = param.trim().match(/^q=([0-9.]+)$/i);
        if (match) {
          const parsed = Number(match[1]);
          if (!Number.isNaN(parsed)) q = parsed;
        }
      }
      return { tag, q, index };
    })
    .filter((item) => item.tag.length > 0 && item.q > 0)
    .sort((a, b) => (b.q !== a.q ? b.q - a.q : a.index - b.index));

  for (const candidate of candidates) {
    const primary = candidate.tag.split("-")[0];
    if (primary === "pl") return "pl";
    if (primary === "en") return "en";
  }

  return DEFAULT_LOCALE;
}
