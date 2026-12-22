"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ACTIVE_LOCALES,
  DEFAULT_LOCALE,
  isActiveLocale,
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
  type ActiveLocale,
} from "@/config/locales";
import { createTranslator, getMessages, type Messages } from "@/lib/i18n";
import { registerCatalog, type Catalog } from "@/lib/i18n/catalog";

export interface LocaleContextValue {
  locale: ActiveLocale;
  messages: Messages;
  t: (path: string, fallback?: string) => string;
  switchLocale: (nextLocale: ActiveLocale) => void;
  buildLocalizedPath: (href: string, targetLocale?: ActiveLocale) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function isExternalHref(href: string): boolean {
  return (
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.startsWith("mailto:") ||
    href.startsWith("tel:") ||
    href.startsWith("#")
  );
}

export function prefixHrefWithLocale(
  href: string,
  locale: ActiveLocale,
): string {
  if (!href || isExternalHref(href)) return href;

  // Already prefixed with an active locale (/en, /en/..., /pl, /pl/...)
  const alreadyPrefixed = ACTIVE_LOCALES.some(
    (code) =>
      href === `/${code}` ||
      href.startsWith(`/${code}/`) ||
      href.startsWith(`/${code}?`) ||
      href.startsWith(`/${code}#`),
  );
  if (alreadyPrefixed) {
    return href;
  }

  if (href === "/") {
    return `/${locale}`;
  }

  if (href.startsWith("/")) {
    return `/${locale}${href}`;
  }

  return `/${locale}/${href}`;
}

/** Fired just before the language changes, so a page can keep its choices. */
export const LOCALE_SWITCH_EVENT = "discoveryourtrip:locale-switch";

export interface LocaleSwitchDetail {
  /** The query the next page opens with; listeners may add to it. */
  params: URLSearchParams;
}

export function swapPathnameLocale(
  pathname: string,
  nextLocale: ActiveLocale,
): string {
  if (!pathname || pathname === "/") {
    return `/${nextLocale}`;
  }

  const segments = pathname.split("/");
  // segments[0] is '' for leading slash
  if (segments.length > 1 && isActiveLocale(segments[1])) {
    segments[1] = nextLocale;
    return segments.join("/") || `/${nextLocale}`;
  }

  return prefixHrefWithLocale(pathname, nextLocale);
}

function persistLocalePreference(nextLocale: ActiveLocale): void {
  if (typeof document !== "undefined") {
    document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
    } catch {
      // Ignore storage errors in private browsing
    }
  }
}

export function LocaleProvider({
  locale,
  catalog = null,
  children,
}: {
  locale: ActiveLocale;
  /** The page language's catalogue, from the server (null for English). */
  catalog?: Catalog | null;
  children: ReactNode;
}) {
  // Registered while rendering, before any child reads a translation. The
  // registry is idempotent: the same catalogue object is kept as it is.
  if (catalog) registerCatalog(locale, catalog);
  const router = useRouter();
  const pathname = usePathname() ?? `/${locale}`;

  const messages = useMemo(() => getMessages(locale), [locale]);
  const t = useMemo(() => createTranslator(locale), [locale]);

  const buildLocalizedPath = useCallback(
    (href: string, targetLocale: ActiveLocale = locale) =>
      prefixHrefWithLocale(href, targetLocale),
    [locale],
  );

  const switchLocale = useCallback(
    (nextLocale: ActiveLocale) => {
      if (!isActiveLocale(nextLocale) || nextLocale === locale) return;
      persistLocalePreference(nextLocale);

      const nextPath = swapPathnameLocale(pathname, nextLocale);
      // Keep the page state: query (town, dates, tier, filters) and anchor.
      // Open booking panels add the choices made on this page to the query.
      const params = new URLSearchParams(
        typeof window !== "undefined" ? window.location.search : "",
      );
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent<LocaleSwitchDetail>(LOCALE_SWITCH_EVENT, {
            detail: { params },
          }),
        );
      }
      const query = params.toString();
      const hash = typeof window !== "undefined" ? window.location.hash : "";
      const targetUrl = `${nextPath}${query ? `?${query}` : ""}${hash}`;

      router.push(targetUrl);
    },
    [locale, pathname, router],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      messages,
      t,
      switchLocale,
      buildLocalizedPath,
    }),
    [locale, messages, t, switchLocale, buildLocalizedPath],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    // Graceful fallback if rendered outside LocaleProvider (e.g. unit tests)
    return {
      locale: DEFAULT_LOCALE,
      messages: getMessages(DEFAULT_LOCALE),
      t: createTranslator(DEFAULT_LOCALE),
      switchLocale: () => {},
      buildLocalizedPath: (href, targetLocale = DEFAULT_LOCALE) =>
        prefixHrefWithLocale(href, targetLocale),
    };
  }
  return ctx;
}
