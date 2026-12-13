import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import {
  ACTIVE_LOCALES,
  isActiveLocale,
  LOCALE_COOKIE_NAME,
  LOCALE_REGISTRY,
  parseAcceptLanguageLocale,
} from "@/config/locales";
import {
  prefixHrefWithLocale,
  swapPathnameLocale,
} from "@/context/LocaleContext";
import { checkDateSeasonContradiction, validateAvailabilityForDate } from "@/lib/availability";
import {
  formatAdultsCount,
  formatDateLocalized,
  formatDurationBadge,
  formatPriceEur,
  formatSeasonLabel,
  formatToursCount,
  getMessages,
  localizeAvailabilityResult,
  pluralizePl,
} from "@/lib/i18n/index";
import { enMessages } from "@/lib/i18n/messages.en";
import { plMessages } from "@/lib/i18n/messages.pl";
import {
  getLocalizedCatalogService,
  getLocalizedCollections,
  getLocalizedDestinations,
  getLocalizedTours,
} from "@/lib/localizeData";
import { getStartingPriceForTour } from "@/lib/pricing";
import {
  getExperienceTierLabel,
  getOptionTierBadgeLabel,
  normalizeVipDisplayCopy,
} from "@/lib/terminology";
import { proxy } from "@/proxy";

function collectLeafPaths(obj: unknown, prefix = ""): Map<string, string> {
  const result = new Map<string, string>();
  if (typeof obj === "string") {
    result.set(prefix, obj);
    return result;
  }
  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      for (const [k, v] of collectLeafPaths(item, `${prefix}[${index}]`)) {
        result.set(k, v);
      }
    });
    return result;
  }
  if (obj && typeof obj === "object") {
    for (const [key, val] of Object.entries(obj)) {
      const nextPrefix = prefix ? `${prefix}.${key}` : key;
      for (const [k, v] of collectLeafPaths(val, nextPrefix)) {
        result.set(k, v);
      }
    }
  }
  return result;
}

describe("locale configuration & Accept-Language parsing", () => {
  it("enables only EN and PL while keeping bs/fr/de/it disabled in registry", () => {
    expect(ACTIVE_LOCALES).toEqual(["en", "pl"]);
    expect(isActiveLocale("en")).toBe(true);
    expect(isActiveLocale("pl")).toBe(true);
    expect(isActiveLocale("bs")).toBe(false);
    expect(isActiveLocale("fr")).toBe(false);

    expect(LOCALE_REGISTRY.en.enabled).toBe(true);
    expect(LOCALE_REGISTRY.pl.enabled).toBe(true);
    expect(LOCALE_REGISTRY.bs.enabled).toBe(false);
    expect(LOCALE_REGISTRY.fr.enabled).toBe(false);
    expect(LOCALE_REGISTRY.de.enabled).toBe(false);
    expect(LOCALE_REGISTRY.it.enabled).toBe(false);
  });

  it("resolves Accept-Language header weights cleanly", () => {
    expect(parseAcceptLanguageLocale("pl-PL,pl;q=0.9,en-US;q=0.8")).toBe("pl");
    expect(parseAcceptLanguageLocale("en-GB,en;q=0.9,pl;q=0.4")).toBe("en");
    expect(parseAcceptLanguageLocale("de-DE,fr;q=0.8")).toBe("en");
    expect(parseAcceptLanguageLocale(null)).toBe("en");
  });
});

describe("Next.js 16 proxy routing & legacy aliases", () => {
  it("redirects unprefixed routes using cookie first, then Accept-Language, preserving query strings", () => {
    const reqCookiePl = new NextRequest("https://tunaya.travel/tours?city=monastir", {
      headers: {
        cookie: `${LOCALE_COOKIE_NAME}=pl`,
        "accept-language": "en-US,en;q=0.9",
      },
    });
    const resCookiePl = proxy(reqCookiePl);
    expect(resCookiePl.status).toBe(307);
    expect(resCookiePl.headers.get("location")).toBe(
      "https://tunaya.travel/pl/tours?city=monastir",
    );

    const reqAcceptPl = new NextRequest("https://tunaya.travel/", {
      headers: {
        "accept-language": "pl-PL,pl;q=0.9,en;q=0.7",
      },
    });
    const resAcceptPl = proxy(reqAcceptPl);
    expect(resAcceptPl.status).toBe(307);
    expect(resAcceptPl.headers.get("location")).toBe("https://tunaya.travel/pl");

    const reqDefaultEn = new NextRequest(
      "https://tunaya.travel/tours/two-day-sahara-express?city=monastir",
    );
    const resDefaultEn = proxy(reqDefaultEn);
    expect(resDefaultEn.status).toBe(307);
    expect(resDefaultEn.headers.get("location")).toBe(
      "https://tunaya.travel/en/tours/two-day-sahara-express?city=monastir",
    );
  });

  it("redirects legacy /private, /private-tours, and /collections/private-experiences aliases", () => {
    const unprefixedPrivate = proxy(
      new NextRequest("https://tunaya.travel/private?city=monastir", {
        headers: { cookie: `${LOCALE_COOKIE_NAME}=pl` },
      }),
    );
    expect(unprefixedPrivate.status).toBe(307);
    expect(unprefixedPrivate.headers.get("location")).toBe(
      "https://tunaya.travel/pl/vip?city=monastir",
    );

    const localizedPrivateTours = proxy(
      new NextRequest("https://tunaya.travel/en/private-tours?ref=home"),
    );
    expect(localizedPrivateTours.status).toBe(307);
    expect(localizedPrivateTours.headers.get("location")).toBe(
      "https://tunaya.travel/en/vip?ref=home",
    );

    const legacyCol = proxy(
      new NextRequest("https://tunaya.travel/pl/collections/private-experiences"),
    );
    expect(legacyCol.status).toBe(307);
    expect(legacyCol.headers.get("location")).toBe(
      "https://tunaya.travel/pl/collections/the-vip-collection",
    );
  });

  it("passes through active locale prefixes and disabled prefixes cleanly", () => {
    const activeEn = proxy(new NextRequest("https://tunaya.travel/en/vip"));
    expect(activeEn.headers.get("location")).toBeNull();

    const activePl = proxy(new NextRequest("https://tunaya.travel/pl/tours"));
    expect(activePl.headers.get("location")).toBeNull();

    const disabledFr = proxy(new NextRequest("https://tunaya.travel/fr/tours"));
    expect(disabledFr.headers.get("location")).toBeNull();
  });
});

describe("EN & PL dictionary parity, terminology, and copy integrity", () => {
  it("has 100% key parity between enMessages and plMessages with non-empty values", () => {
    const enLeaves = collectLeafPaths(enMessages);
    const plLeaves = collectLeafPaths(plMessages);

    expect(Array.from(enLeaves.keys()).sort()).toEqual(
      Array.from(plLeaves.keys()).sort(),
    );

    for (const [key, val] of plLeaves.entries()) {
      expect(val.trim().length, `Empty PL key: ${key}`).toBeGreaterThan(0);
      expect(val, `Legacy 'Prywatna wycieczka' found in ${key}`).not.toMatch(
        /Prywatna wycieczka|Opcja prywatna/i,
      );
    }
  });

  it("matches exact hero, short experiences, and VIP terminology copy", () => {
    const en = getMessages("en");
    const pl = getMessages("pl");

    expect(en.home.hero.headline).toBe("Small adventures. Unforgettable memories.");
    expect(pl.home.hero.headline).toBe("Małe przygody. Niezapomniane wspomnienia.");
    expect(en.home.shortExperiences.title).toBe(
      "A little adventure. Plenty of time to relax.",
    );
    expect(pl.home.shortExperiences.title).toBe(
      "Odrobina przygody. Mnóstwo czasu na relaks.",
    );
    expect(en.vip.heroTitle).toBe("Your journey. Your way.");
    expect(pl.vip.heroTitle).toBe("Twoja podróż. Na Twoich zasadach.");
    expect(pl.terminology.vipExperience).toBe("Wycieczka VIP");
    expect(pl.terminology.vipOption).toBe("Opcja VIP");
    expect(pl.terminology.standardExperience).toBe("Wycieczka standardowa");
    expect(pl.terminology.priceOnRequest).toBe("Cena na zapytanie");
  });
});

describe("formatting, pluralization, terminology & availability localization", () => {
  it("formats EUR prices without converting to PLN", () => {
    const enPrice = formatPriceEur(155, "en");
    const plPrice = formatPriceEur(155, "pl");
    expect(enPrice).toContain("155");
    expect(enPrice).toContain("€");
    expect(plPrice).toContain("155");
    expect(plPrice).toContain("€");
    expect(plPrice.toLowerCase()).not.toContain("zł");
    expect(plPrice.toLowerCase()).not.toContain("pln");
    expect(formatPriceEur(null, "pl")).toBe("Cena na zapytanie");
  });

  it("applies Polish pluralization rules accurately", () => {
    expect(pluralizePl(1, "wycieczka", "wycieczki", "wycieczek")).toBe("wycieczka");
    expect(pluralizePl(2, "wycieczka", "wycieczki", "wycieczek")).toBe("wycieczki");
    expect(pluralizePl(4, "wycieczka", "wycieczki", "wycieczek")).toBe("wycieczki");
    expect(pluralizePl(5, "wycieczka", "wycieczki", "wycieczek")).toBe("wycieczek");
    expect(pluralizePl(12, "wycieczka", "wycieczki", "wycieczek")).toBe("wycieczek");
    expect(pluralizePl(23, "wycieczka", "wycieczki", "wycieczek")).toBe("wycieczki");

    expect(formatAdultsCount(1, "pl")).toBe("1 osoba dorosła");
    expect(formatAdultsCount(2, "pl")).toBe("2 osoby dorosłe");
    expect(formatAdultsCount(5, "pl")).toBe("5 osób dorosłych");
    expect(formatToursCount(3, "pl")).toBe("3 wycieczki");
  });

  it("formats localized dates, season labels, duration badges, and availability statuses", () => {
    expect(formatDateLocalized("2026-06-18", "en")).toContain("2026");
    expect(formatDateLocalized("2026-06-18", "pl")).toContain("2026");
    expect(formatSeasonLabel("summer", "pl", true)).toBe("Lato");
    expect(formatDurationBadge({ durationHours: 2.5, durationDays: 1 }, "pl")).toBe(
      "1–3 godziny",
    );
    expect(formatDurationBadge({ durationHours: 37, durationDays: 2 }, "pl")).toBe(
      "Dwudniowa Sahara",
    );

    const avRes = validateAvailabilityForDate({
      availability: {
        availableDaysOfWeek: [1, 3, 5],
        blackoutDates: [],
        dateExceptions: [],
        availableSeasons: ["summer"],
        operatingMonths: [6, 7, 8],
        minAdvanceHours: 12,
        maxAdvanceDays: 365,
        instantConfirmation: true,
      },
      date: "2026-12-16",
      referenceDate: new Date(2026, 5, 1),
    });
    const plAv = localizeAvailabilityResult(avRes, "pl", "2026-12-16");
    expect(plAv.available).toBe(false);
    expect(plAv.statusLabel).toBe("Poza sezonem operacyjnym tej wycieczki");

    const contradictionPl = checkDateSeasonContradiction("2026-07-15", "winter", "pl");
    expect(contradictionPl.hasContradiction).toBe(true);
    expect(contradictionPl.message).toContain("Lato");
    expect(contradictionPl.message).toContain("Zima");
  });

  it("maps internal tourType to customer-facing VIP vs Standard labels", () => {
    expect(getExperienceTierLabel("private", "en")).toBe("VIP Experience");
    expect(getExperienceTierLabel("private", "pl")).toBe("Wycieczka VIP");
    expect(getOptionTierBadgeLabel("group", "pl")).toBe("Opcja standardowa");
    expect(normalizeVipDisplayCopy("Private Option", "en")).toBe("VIP Option");
    expect(normalizeVipDisplayCopy("Opcja prywatna", "pl")).toBe("Opcja VIP");
  });
});

describe("URL locale helpers & localized data loading", () => {
  it("prefixes internal hrefs and swaps locale cleanly", () => {
    expect(prefixHrefWithLocale("/tours", "pl")).toBe("/pl/tours");
    expect(prefixHrefWithLocale("/en/tours", "pl")).toBe("/en/tours");
    expect(prefixHrefWithLocale("https://example.com", "pl")).toBe(
      "https://example.com",
    );
    expect(swapPathnameLocale("/en/tours/two-day-sahara-express", "pl")).toBe(
      "/pl/tours/two-day-sahara-express",
    );
    expect(swapPathnameLocale("/pl", "en")).toBe("/en");
  });

  it("loads localized tours, destinations, collections, and keeps tourType='private' intact", async () => {
    const [toursEn, toursPl, destinations, collections, plCatalog] =
      await Promise.all([
        getLocalizedTours("en"),
        getLocalizedTours("pl"),
        getLocalizedDestinations("en"),
        getLocalizedCollections("en"),
        getLocalizedCatalogService("pl"),
      ]);

    expect(toursEn).toHaveLength(27);
    expect(toursPl).toHaveLength(27);
    expect(destinations).toHaveLength(6);
    expect(collections).toHaveLength(12);
    expect(collections.some((c) => c.slug === "the-vip-collection")).toBe(true);
    expect(
      collections.some((c) => c.slug === "perfect-for-your-hotel-holiday"),
    ).toBe(true);
    expect(plCatalog.getAllTours()).toHaveLength(27);

    // Ensure no customer-facing Private Option / Private Tour leaked in base excursions.json
    const vipTours = toursEn.filter((t) => t.tourTypes.includes("private"));
    expect(vipTours.length).toBeGreaterThan(15);
    for (const tour of toursEn) {
      expect(tour.title).not.toMatch(/\bPrivate Tour\b/i);
      for (const opt of tour.departureOptions) {
        for (const variant of opt.variants) {
          expect(variant.title).not.toMatch(/\bPrivate (Option|Tour|Experience)\b/i);
        }
      }
    }

    // PL starting price label keeps EUR and Polish prefix
    const startPl = getStartingPriceForTour(toursPl[0], "monastir", "pl");
    expect(startPl.priceScopeLabel).toContain("Z:");
  });
});
