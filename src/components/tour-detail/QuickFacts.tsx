"use client";

import { PhoneFold } from "@/components/ui/PhoneFold";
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
import { guideConfirmsLabel, pickupWindowText } from "@/lib/pickupTime";
import { inclusionLabel, inclusionsFor, tierOf, type PackageTier } from "@/lib/inclusions";
import { parseClock } from "@/lib/dayline";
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

function inferMealsLabel(tour: Tour, tier: PackageTier, locale: ActiveLocale): string {
  if (tour.confirmationStatus === "sample-unconfirmed") {
    return tx(locale, "Confirmed by operator on inquiry", "Potwierdzane przez organizatora przy zapytaniu");
  }

  const includedText = tour.included.join(" ").toLowerCase();
  const hasBreakfast =
    includedText.includes("breakfast") || includedText.includes("śniadani");
  // Lunch follows the chosen package, never a guess from the text.
  const hasLunch = inclusionsFor(tour.slug, tier).lunch === "included";
  const hasDinner =
    includedText.includes("dinner") || includedText.includes("kolacj");

  if (hasBreakfast && hasLunch && hasDinner) {
    return tx(locale, "Breakfast, lunch and dinner included", "Śniadanie, obiad i kolacja w cenie");
  }
  if (hasLunch && hasDinner) {
    return tx(locale, "Lunch and dinner included", "Obiad i kolacja w cenie");
  }
  if (hasLunch) {
    return tx(locale, "Lunch included", "Obiad w cenie");
  }
  if (hasDinner) {
    return tx(locale, "Dinner included, lunch not included", "Kolacja w cenie, obiad nie");
  }
  if (
    includedText.includes("tea") ||
    includedText.includes("herbat") ||
    includedText.includes("refreshment") ||
    includedText.includes("poczęstun") ||
    includedText.includes("water") ||
    includedText.includes("woda")
  ) {
    return tx(locale, "Light refreshments included, lunch not included", "Lekki poczęstunek w cenie, obiad nie");
  }
  return tx(locale, "Not included, there is time to eat on the way", "Nie są w cenie, jest czas na jedzenie po drodze");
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
  const tier = tierOf(activeVariant.tourType);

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
  const timed = parseClock(departureTime) !== null;

  const facts: [string, string | undefined][] = [
    [td.duration, formatActiveDuration(tour, activeOption, locale)],
    [td.departureCity, activeOption.cityName],
    ...(hotelRanges.length === 0 && timed
      ? ([
          [tx(locale, "Leaves", "Wyjazd"), departureTime],
          [tx(locale, "Returns", "Powrót"), formatReturnTime(returnTime, locale)],
        ] as [string, string | undefined][])
      : []),
    [
      tx(locale, "Hotel pickup", "Odbiór z hotelu"),
      hotelRanges.length > 0
        ? `${formatPickupRanges(locale, hotelRanges)} (${tx(locale, "depends on your hotel", "zależy od hotelu")})`
        : !timed
        ? guideConfirmsLabel(locale)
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
    [tx(locale, "Meals", "Wyżywienie"), inferMealsLabel(tour, tier, locale)],
    [
      tx(locale, "Entrance tickets", "Bilety wstępu"),
      inclusionLabel("tickets", inclusionsFor(tour.slug, tier).tickets, locale),
    ],
    [td.difficulty, td.difficultyLevels[tour.difficulty]],
    [
      td.weatherDependency,
      getWeatherDependencyMeta(tour.weatherDependency.level, locale).shortLabel,
    ],
  ];

  return (
    <section data-testid="quick-facts" aria-label={tx(locale, "Tour details", "Szczegóły wycieczki")}>
      <PhoneFold testId="quick-facts" title={tx(locale, "Tour details", "Szczegóły wycieczki")} headingClassName="text-2xl max-sm:border-y max-sm:border-ink/15 max-sm:text-xl">
      <p className="sr-only">{getPageCopy(locale).detail.facts}</p>
      <dl className="grid border-ink/15 sm:mt-4 sm:border-t sm:grid-cols-2 sm:gap-x-12 lg:grid-cols-3">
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
      </PhoneFold>
    </section>
  );
}
