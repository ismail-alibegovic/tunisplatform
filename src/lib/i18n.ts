import { ACTIVE_LOCALE, type ActiveLocale, type SupportedLocale } from "@/config/locales";
import { createTranslator, getMessages, type Messages } from "@/lib/i18n/index";

export type { Messages };
export { createTranslator, getMessages };

/**
 * Legacy compatibility helper retained for existing consumers & tests.
 */
export type TranslationDictionary = Messages;

export function getDictionary(
  locale: SupportedLocale | ActiveLocale = ACTIVE_LOCALE,
): Messages {
  return getMessages(locale);
}

export function t(
  path: string,
  locale: SupportedLocale | ActiveLocale = ACTIVE_LOCALE,
): string {
  return createTranslator(locale)(path);
}
