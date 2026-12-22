import { LOCALE_REGISTRY } from "@/config/locales";
import type { ActiveLocale } from "@/config/locales";

/** Names of languages in the reader's language, e.g. "Polish, German". */
export function formatGuideLanguages(
  codes: readonly string[],
  locale: ActiveLocale,
): string {
  const tag = LOCALE_REGISTRY[locale].intlLocale;
  const names = new Intl.DisplayNames([tag], { type: "language" });
  // Engines disagree on case (Safari: "Polacco", Node and Chrome: "polacco"),
  // which broke hydration; one capitalised form everywhere.
  return codes
    .map((code) => {
      const name = names.of(code) ?? code;
      return name.charAt(0).toLocaleUpperCase(tag) + name.slice(1);
    })
    .join(", ");
}
