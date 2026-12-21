"use client";

import {
  formatActiveDuration,
  formatOperatingMonths,
  formatReturnTime,
  formatSeasonList,
  getEffectiveSeasonsAndMonths,
  getWeatherDependencyMeta,
  localizeGuideLanguages,
} from "@/components/tour-detail/tourDetailFormat";
import type { ActiveLocale } from "@/config/locales";
import { useLocale } from "@/context/LocaleContext";
import { pickupWindowText } from "@/lib/pickupTime";
import { getPageCopy } from "@/lib/i18n/pages";
import type {
  PickupLocation,
  Tour,
  TourDepartureOption,
  TourVariant,
} from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";
import { pickupRangeFor } from "@/lib/hotelPickup";
import { formatPickupRanges } from "@/lib/pickupDisplay";

export interface QuickFactsProps {
  tour: Tour;
  activeOption: TourDepartureOption;
  activeVariant: TourVariant;
  pickupLocations: PickupLocation[];
}

type Meals = "all" | "lunch-dinner" | "breakfast-dinner" | "breakfast" | "lunch" | "dinner" | "meal" | "refreshments" | "none";

// The list is translated text, so each word is looked for in all six languages.
// \p{L} instead of \b, which does not know letters such as é or č.
const FULL_BOARD = /full board|pełne wyżywienie|pension complète|vollpension|pensione completa|pun(i|og)? pansion/;
const BREAKFAST = /breakfast|śniada|petits?[- ]déj|frühstück|colazion|doruč/;
const LUNCH = /lunch|obiad|bbq|grill|(?<!petits?[- ])déjeuner|mittag|pranz|(?<!do)ruč(ak|k)/;
const DINNER = /dinner|kolacj|dîner|abendessen|(?<!\p{L})cen[ae](?!\p{L})|(?<!\p{L})večer(a|e|u|om)(?!\p{L})/u;
const MEAL = /(?<!\p{L})meals?(?!\p{L})|posiłe?k|repas|ganze essen|pasto|obrok/u;
const REFRESHMENTS =
  /(?<!\p{L})(tea|herbat\p{L}*|refreshments?|snacks?|poczęstun\p{L}*|thé|\p{L}*tee(?:pause)?|tè|čaj\p{L}*|rafraîch\p{L}*|\p{L}*erfrisch\p{L}*|rinfresc\p{L}*|osvježenj\p{L}*)(?!\p{L})/u;

/** What the included list says about food, whatever language it is in. */
export function inferMeals(tour: Pick<Tour, "included">): Meals {
  const text = tour.included.join(" | ").toLowerCase();
  const [breakfast, lunch, dinner] = [BREAKFAST, LUNCH, DINNER].map((word) => word.test(text));
  if (FULL_BOARD.test(text) || (breakfast && lunch && dinner)) return "all";
  if (lunch && dinner) return "lunch-dinner";
  if (breakfast && dinner) return "breakfast-dinner";
  if (lunch) return "lunch";
  if (dinner) return "dinner";
  if (breakfast) return "breakfast";
  if (MEAL.test(text)) return "meal";
  return REFRESHMENTS.test(text) ? "refreshments" : "none";
}

function inferMealsLabel(tour: Tour, locale: ActiveLocale): string {
  if (tour.confirmationStatus === "sample-unconfirmed") {
    return tx(locale, "Confirmed by operator on inquiry", "Potwierdzane przez organizatora przy zapytaniu");
  }
  switch (inferMeals(tour)) {
    case "all":
      return tx(locale, "Breakfast, lunch and dinner included", "Śniadanie, obiad i kolacja w cenie");
    case "lunch-dinner":
      return tx(locale, "Lunch and dinner included", "Obiad i kolacja w cenie");
    case "breakfast-dinner":
      return tx(locale, "Breakfast and dinner included", "Śniadanie i kolacja w cenie");
    case "breakfast":
      return tx(locale, "Breakfast included", "Śniadanie w cenie");
    case "lunch":
      return tx(locale, "Lunch included", "Obiad w cenie");
    case "dinner":
      return tx(locale, "Dinner included", "Kolacja w cenie");
    case "meal":
      return tx(locale, "Meal included", "Posiłek w cenie");
    case "refreshments":
      return tx(locale, "Light refreshments included", "Lekki poczęstunek w cenie");
    default:
      return tx(locale, "Not included, there is time to eat on the way", "Nie są w cenie, jest czas na jedzenie po drodze");
  }
}

function inferTourTypeLabel(tour: Tour, locale: ActiveLocale): string {
  const hasGroup = tour.tourTypes.includes("group");
  const hasPrivate = tour.tourTypes.includes("private");
  if (hasGroup && hasPrivate) {
    return tx(locale, "Standard or VIP", "Standard lub VIP");
  }
  if (hasPrivate) {
    return tx(locale, "VIP Experience", "Wycieczka VIP");
  }
  return tx(locale, "Standard Experience", "Wycieczka standardowa");
}

export function QuickFacts({
  tour,
  activeOption,
  activeVariant,
  pickupLocations,
}: QuickFactsProps) {
  const { locale, messages } = useLocale();
  const td = messages.tourDetail;

  const languagesList = localizeGuideLanguages(
    [...activeVariant.languages, ...tour.languages],
    locale,
  ).join(", ");

  const { availableSeasons, operatingMonths, isYearRound } =
    getEffectiveSeasonsAndMonths(tour, activeOption);
  const months = formatOperatingMonths(operatingMonths, locale);
  const season = isYearRound
    ? tx(locale, "All year", "Cały rok")
    : formatSeasonList(availableSeasons, { locale });
  const { pickupWindowStart, pickupWindowEnd, departureTime, returnTime } =
    activeOption.schedule;

  const hotelRanges = pickupRangeFor(tour.slug, activeOption.citySlug);

  const facts: [string, string | undefined][] = [
    [td.duration, formatActiveDuration(tour, activeOption, locale)],
    [td.departureCity, activeOption.cityName],
    ...(hotelRanges.length === 0
      ? ([
          [tx(locale, "Leaves", "Wyjazd"), departureTime],
          [tx(locale, "Returns", "Powrót"), returnTime && formatReturnTime(returnTime, locale)],
        ] as [string, string | undefined][])
      : []),
    [
      tx(locale, "Hotel pickup", "Odbiór z hotelu"),
      hotelRanges.length > 0
        ? `${formatPickupRanges(locale, hotelRanges)} (${tx(locale, "depends on your hotel", "zależy od hotelu")})`
        : pickupWindowStart
        ? `${pickupWindowStart}–${pickupWindowEnd ?? departureTime}`
        : pickupLocations[0]
          ? pickupWindowText(pickupLocations[0].pickupWindow, departureTime, locale)
          : undefined,
    ],
    [
      tx(locale, "Season", "Sezon"),
      months && !isYearRound ? `${season} (${months})` : season,
    ],
    [td.groupType, inferTourTypeLabel(tour, locale)],
    [tx(locale, "Transport", "Transport"), activeVariant.vehicleLabel],
    [
      td.languages,
      languagesList &&
        `${languagesList} (${tx(locale, "to be confirmed with the booking", "do potwierdzenia przy rezerwacji")})`,
    ],
    [tx(locale, "Meals", "Wyżywienie"), inferMealsLabel(tour, locale)],
    [td.difficulty, td.difficultyLevels[tour.difficulty]],
    [
      td.weatherDependency,
      getWeatherDependencyMeta(tour.weatherDependency.level, locale).shortLabel,
    ],
  ];

  return (
    <section data-testid="quick-facts" aria-labelledby="quick-facts-title">
      <h2 id="quick-facts-title" className="text-2xl">
        {tx(locale, "Tour details", "Szczegóły wycieczki")}
      </h2>
      <p className="sr-only">{getPageCopy(locale).detail.facts}</p>
      <dl className="mt-4 grid border-t border-ink/15 sm:grid-cols-2 sm:gap-x-12 lg:grid-cols-3">
        {facts.map(
          ([label, value]) =>
            value && (
              <div
                key={label}
                className="grid grid-cols-[8.5rem_1fr] gap-3 border-b border-ink/10 py-2.5"
              >
                <dt className="text-[15px] text-slate">{label}</dt>
                <dd className="min-w-0 break-words text-[15px] font-semibold">
                  {value}
                </dd>
              </div>
            ),
        )}
      </dl>
    </section>
  );
}
