export const SUPPORTED_LOCALES = ["en", "pl", "bs", "fr", "de", "it"] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const ACTIVE_LOCALE: SupportedLocale = "en";

export interface LocaleDefinition {
  code: SupportedLocale;
  nativeName: string;
  englishName: string;
  shortLabel: string;
  direction: "ltr" | "rtl";
  enabled: boolean;
}

export const LOCALE_REGISTRY: Record<SupportedLocale, LocaleDefinition> = {
  en: {
    code: "en",
    nativeName: "English",
    englishName: "English",
    shortLabel: "EN",
    direction: "ltr",
    enabled: true,
  },
  pl: {
    code: "pl",
    nativeName: "Polski",
    englishName: "Polish",
    shortLabel: "PL",
    direction: "ltr",
    enabled: false,
  },
  bs: {
    code: "bs",
    nativeName: "Bosanski",
    englishName: "Bosnian",
    shortLabel: "BS",
    direction: "ltr",
    enabled: false,
  },
  fr: {
    code: "fr",
    nativeName: "Français",
    englishName: "French",
    shortLabel: "FR",
    direction: "ltr",
    enabled: false,
  },
  de: {
    code: "de",
    nativeName: "Deutsch",
    englishName: "German",
    shortLabel: "DE",
    direction: "ltr",
    enabled: false,
  },
  it: {
    code: "it",
    nativeName: "Italiano",
    englishName: "Italian",
    shortLabel: "IT",
    direction: "ltr",
    enabled: false,
  },
};

export function isSupportedLocale(value: string): value is SupportedLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}
