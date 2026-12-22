import { NextResponse, type NextRequest } from "next/server";
import {
  type ActiveLocale,
  isActiveLocale,
  isSupportedLocale,
  LEGACY_LOCALE_COOKIE_NAME,
  LOCALE_COOKIE_NAME,
  parseAcceptLanguageLocale,
} from "@/config/locales";

function resolveRequestLocale(request: NextRequest): ActiveLocale {
  const cookieLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
  if (isActiveLocale(cookieLocale)) {
    return cookieLocale;
  }
  const legacyCookieLocale = request.cookies.get(
    LEGACY_LOCALE_COOKIE_NAME,
  )?.value;
  if (isActiveLocale(legacyCookieLocale)) {
    return legacyCookieLocale;
  }
  return parseAcceptLanguageLocale(request.headers.get("accept-language"));
}

function buildRedirectUrl(
  request: NextRequest,
  targetPathname: string,
): URL {
  const url = request.nextUrl.clone();
  url.pathname = targetPathname;
  return url;
}

function normalizeTrailingSlash(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

export function proxy(request: NextRequest) {
  const rawPathname = request.nextUrl.pathname;
  const pathname = normalizeTrailingSlash(rawPathname);
  const preferredLocale = resolveRequestLocale(request);

  // 1. Legacy unprefixed aliases
  if (pathname === "/private" || pathname === "/private-tours") {
    return NextResponse.redirect(
      buildRedirectUrl(request, `/${preferredLocale}/vip`),
      307,
    );
  }

  if (pathname === "/collections/private-experiences") {
    return NextResponse.redirect(
      buildRedirectUrl(
        request,
        `/${preferredLocale}/collections/the-vip-collection`,
      ),
      307,
    );
  }

  // 2. Legacy localized aliases: /{locale}/private, /{locale}/private-tours, /{locale}/collections/private-experiences
  const localizedPrivateMatch = pathname.match(
    /^\/([a-z]{2})\/(private|private-tours)$/,
  );
  if (localizedPrivateMatch && isActiveLocale(localizedPrivateMatch[1])) {
    const lang = localizedPrivateMatch[1];
    return NextResponse.redirect(
      buildRedirectUrl(request, `/${lang}/vip`),
      307,
    );
  }

  const localizedCollectionMatch = pathname.match(
    /^\/([a-z]{2})\/collections\/private-experiences$/,
  );
  if (localizedCollectionMatch && isActiveLocale(localizedCollectionMatch[1])) {
    const lang = localizedCollectionMatch[1];
    return NextResponse.redirect(
      buildRedirectUrl(request, `/${lang}/collections/the-vip-collection`),
      307,
    );
  }

  // The price list is gone: prices stand on the excursions, circuits and
  // packages themselves. An old link opens the excursions of the same town.
  const priceList = pathname.match(/^(?:\/([a-z]{2}))?\/price-list$/);
  if (priceList && (!priceList[1] || isActiveLocale(priceList[1]))) {
    const url = buildRedirectUrl(request, `/${priceList[1] ?? preferredLocale}/tours`);
    const town = url.searchParams.get("region");
    url.search = town && town !== "all" ? `?city=${encodeURIComponent(town)}` : "";
    return NextResponse.redirect(url, 307);
  }

  // 3. Check leading segment for locale prefix
  const segments = pathname.split("/").filter(Boolean);
  const firstSegment = segments[0];

  if (firstSegment && isActiveLocale(firstSegment)) {
    return NextResponse.next();
  }

  // Supported locales that are not published pass through to the [lang] layout, so notFound() answers 404 cleanly
  if (firstSegment && isSupportedLocale(firstSegment)) {
    return NextResponse.next();
  }

  // 4. Unprefixed routes -> 307 redirect to /${preferredLocale}${pathname}${search}
  const suffix = pathname === "/" ? "" : pathname;
  return NextResponse.redirect(
    buildRedirectUrl(request, `/${preferredLocale}${suffix}`),
    307,
  );
}

export const config = {
  matcher: [
    "/((?!_next|images|img-sizes|fonts|brand|api|favicon\\.ico|icon\\.svg|robots\\.txt|sitemap\\.xml).*)",
  ],
};
