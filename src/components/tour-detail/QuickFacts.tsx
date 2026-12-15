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

export interface QuickFactsProps {
  tour: Tour;
  activeOption: TourDepartureOption;
  activeVariant: TourVariant;
  pickupLocations: PickupLocation[];
}

function inferMealsLabel(tour: Tour, locale: ActiveLocale): string {
  const isPl = locale === "pl";
  if (tour.confirmationStatus === "sample-unconfirmed") {
    return isPl
      ? "Potwierdzane przez organizatora przy zapytaniu"
      : "Confirmed by operator on inquiry";
  }

  const includedText = tour.included.join(" ").toLowerCase();
  const hasBreakfast =
    includedText.includes("breakfast") || includedText.includes("śniadani");
  const hasLunch =
    includedText.includes("lunch") ||
    includedText.includes("obiad") ||
    includedText.includes("bbq") ||
    includedText.includes("grilla");
  const hasDinner =
    includedText.includes("dinner") || includedText.includes("kolacj");

  if (hasBreakfast && hasLunch && hasDinner) {
    return isPl
      ? "Śniadanie, obiad i kolacja w cenie"
      : "Breakfast, lunch and dinner included";
  }
  if (hasLunch && hasDinner) {
    return isPl
      ? "Obiad i kolacja w cenie"
      : "Lunch and dinner included";
  }
  if (hasLunch) {
    return isPl
      ? "Obiad w cenie"
      : "Lunch included";
  }
  if (
    includedText.includes("tea") ||
    includedText.includes("herbat") ||
    includedText.includes("refreshment") ||
    includedText.includes("poczęstun") ||
    includedText.includes("water") ||
    includedText.includes("woda")
  ) {
    return isPl
      ? "Lekki poczęstunek w cenie"
      : "Light refreshments included";
  }
  return isPl
    ? "Nie są w cenie, jest czas na jedzenie po drodze"
    : "Not included, there is time to eat on the way";
}

function inferTourTypeLabel(tour: Tour, locale: ActiveLocale): string {
  const hasGroup = tour.tourTypes.includes("group");
  const hasPrivate = tour.tourTypes.includes("private");
  const isPl = locale === "pl";
  if (hasGroup && hasPrivate) {
    return isPl ? "Standard lub VIP" : "Standard or VIP";
  }
  if (hasPrivate) {
    return isPl ? "Wycieczka VIP" : "VIP Experience";
  }
  return isPl ? "Wycieczka standardowa" : "Standard Experience";
}

export function QuickFacts({
  tour,
  activeOption,
  activeVariant,
  pickupLocations,
}: QuickFactsProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const td = messages.tourDetail;

  const languagesList = localizeGuideLanguages(
    [...activeVariant.languages, ...tour.languages],
    locale,
  ).join(", ");

  const { availableSeasons, operatingMonths, isYearRound } =
    getEffectiveSeasonsAndMonths(tour, activeOption);
  const months = formatOperatingMonths(operatingMonths, locale);
  const season = isYearRound
    ? isPl
      ? "Cały rok"
      : "All year"
    : formatSeasonList(availableSeasons, { locale });
  const { pickupWindowStart, pickupWindowEnd, departureTime, returnTime } =
    activeOption.schedule;

  const facts: [string, string | undefined][] = [
    [td.duration, formatActiveDuration(tour, activeOption, locale)],
    [td.departureCity, activeOption.cityName],
    [isPl ? "Wyjazd" : "Leaves", departureTime],
    [isPl ? "Powrót" : "Returns", formatReturnTime(returnTime, locale)],
    [
      isPl ? "Odbiór z hotelu" : "Hotel pickup",
      pickupWindowStart
        ? `${pickupWindowStart}–${pickupWindowEnd ?? departureTime}`
        : pickupLocations[0]
          ? pickupWindowText(pickupLocations[0].pickupWindow, departureTime, locale)
          : undefined,
    ],
    [
      isPl ? "Sezon" : "Season",
      months && !isYearRound ? `${season} (${months})` : season,
    ],
    [td.groupType, inferTourTypeLabel(tour, locale)],
    [isPl ? "Transport" : "Transport", activeVariant.vehicleLabel],
    [td.languages, languagesList],
    [isPl ? "Wyżywienie" : "Meals", inferMealsLabel(tour, locale)],
    [td.difficulty, td.difficultyLevels[tour.difficulty]],
    [
      td.weatherDependency,
      getWeatherDependencyMeta(tour.weatherDependency.level, locale).shortLabel,
    ],
  ];

  return (
    <section data-testid="quick-facts" aria-labelledby="quick-facts-title">
      <h2 id="quick-facts-title" className="text-2xl">
        {isPl ? "Szczegóły wycieczki" : "Tour details"}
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
