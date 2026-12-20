import { DEFAULT_LOCALE, type ActiveLocale, type SupportedLocale } from "@/config/locales";
import { pickCopy } from "./catalog";
import { enMessages, type Messages } from "./messages.en";
import { plMessages } from "./messages.pl";

export type { Messages } from "./messages.en";
export { enMessages } from "./messages.en";
export { plMessages } from "./messages.pl";
export * from "./formatting";
export { tx, pickCopy, localizeCopy } from "./catalog";

export function getMessages(
  locale: SupportedLocale | ActiveLocale = DEFAULT_LOCALE,
): Messages {
  return pickCopy(locale, enMessages, plMessages, "messages");
}

export function createTranslator(locale: SupportedLocale | ActiveLocale = DEFAULT_LOCALE) {
  const dict = getMessages(locale);

  return function translate(path: string, fallback?: string): string {
    const parts = path.split(".");
    let cursor: unknown = dict;
    for (const part of parts) {
      if (cursor && typeof cursor === "object" && part in cursor) {
        cursor = (cursor as Record<string, unknown>)[part];
      } else {
        return fallback ?? path;
      }
    }
    return typeof cursor === "string" ? cursor : (fallback ?? path);
  };
}
