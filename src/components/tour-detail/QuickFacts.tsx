"use client";

import {
  BedDouble,
  CalendarRange,
  Car,
  Clock,
  CloudSun,
  Compass,
  Globe,
  Info,
  MapPin,
  Sunrise,
  Sunset,
  Users,
  Utensils,
} from "lucide-react";
import {
  formatActiveDuration,
  formatOperatingMonths,
  formatReturnTime,
  formatSeasonList,
  getConfirmationBadgeMeta,
  getEffectiveSeasonsAndMonths,
  getWeatherDependencyMeta,
  localizeGuideLanguages,
} from "@/components/tour-detail/tourDetailFormat";
import type { ActiveLocale } from "@/config/locales";
import { useLocale } from "@/context/LocaleContext";
import { pluralizePl } from "@/lib/i18n/formatting";
import { cn } from "@/lib/utils";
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
      : "Breakfast, lunch & dinner included";
  }
  if (hasLunch && hasDinner) {
    return isPl
      ? "Obiad i kolacja w obozie w cenie"
      : "Lunch & camp dinner included";
  }
  if (hasLunch) {
    return isPl
      ? "Obiad w cenie (zobacz zakładkę W cenie)"
      : "Lunch included (see Inclusions)";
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
      ? "Lekki poczęstunek / herbata miętowa w cenie"
      : "Light refreshments / mint tea included";
  }
  return isPl
    ? "Posiłki we własnym zakresie (przystanki na trasie)"
    : "Meals not included (free time stops)";
}

function inferTourTypeLabel(tour: Tour, locale: ActiveLocale): string {
  const hasGroup = tour.tourTypes.includes("group");
  const hasPrivate = tour.tourTypes.includes("private");
  const isPl = locale === "pl";
  if (hasGroup && hasPrivate) {
    return isPl ? "Wycieczka standardowa lub VIP" : "Standard or VIP Experience";
  }
  if (hasPrivate) {
    return isPl ? "Wycieczka VIP" : "VIP Experience";
  }
  return isPl ? "Wycieczka standardowa" : "Standard Experience";
}

function formatPickupZonesCount(count: number, locale: ActiveLocale): string {
  if (locale === "pl") {
    return `${count} ${pluralizePl(count, "strefa", "strefy", "stref")}`;
  }
  return `${count} zone${count > 1 ? "s" : ""}`;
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

  const pickupSummary =
    pickupLocations.length > 0
      ? isPl
        ? `Odbiór z hoteli w: ${activeOption.cityName} (${formatPickupZonesCount(pickupLocations.length, "pl")})`
        : `Hotel pickup area in ${activeOption.cityName} (${formatPickupZonesCount(pickupLocations.length, "en")})`
      : isPl
        ? `Odbiór z hotelu lub centrum w: ${activeOption.cityName}`
        : `Hotel & central pickup in ${activeOption.cityName}`;

  const transportLabel =
    activeVariant.vehicleLabel ??
    (tour.category === "mediterranean-coastal"
      ? isPl
        ? "Łódź wycieczkowa + transfer z hotelu"
        : "Marine vessel + hotel transfer"
      : isPl
        ? "Klimatyzowany pojazd wycieczkowy"
        : "Air-conditioned tour vehicle");

  const durationText = formatActiveDuration(tour, activeOption, locale);
  const mealsLabel = inferMealsLabel(tour, locale);
  const tourTypeLabel = inferTourTypeLabel(tour, locale);
  const suitableLabel = tour.familyFriendly
    ? isPl
      ? "Rodziny, pary i miłośnicy kultury"
      : "Families, couples & cultural travellers"
    : isPl
      ? "Dorośli i osoby aktywne"
      : "Adults & active outdoor travellers";

  const { availableSeasons, operatingMonths, isYearRound } =
    getEffectiveSeasonsAndMonths(tour, activeOption);
  const monthsLabel = formatOperatingMonths(operatingMonths, locale);
  const availableSeasonsSummary = isYearRound
    ? isPl
      ? `Cały rok${monthsLabel ? ` (${monthsLabel})` : ""}`
      : `Year-round${monthsLabel ? ` (${monthsLabel})` : ""}`
    : `${formatSeasonList(availableSeasons, { locale })}${monthsLabel ? ` (${monthsLabel})` : ""}`;

  const recommendedSeasonsSummary = formatSeasonList(tour.recommendedSeasons, {
    locale,
  });
  const weatherMeta = getWeatherDependencyMeta(
    tour.weatherDependency.level,
    locale,
  );
  const statusMeta = getConfirmationBadgeMeta(tour.confirmationStatus, locale);

  const isTwoDay =
    activeOption.schedule.durationDays >= 2 ||
    activeOption.schedule.overnightIncluded;

  const returnDisplay = formatReturnTime(
    activeOption.schedule.returnTime,
    locale,
  );

  const departureTimeDisplay = activeOption.schedule.pickupWindowStart
    ? isPl
      ? `${activeOption.schedule.departureTime} (odbiór ${activeOption.schedule.pickupWindowStart}–${activeOption.schedule.pickupWindowEnd ?? activeOption.schedule.departureTime})`
      : `${activeOption.schedule.departureTime} (Pickup ${activeOption.schedule.pickupWindowStart}–${activeOption.schedule.pickupWindowEnd ?? activeOption.schedule.departureTime})`
    : activeOption.schedule.departureTime;

  const facts = [
    {
      label: td.duration,
      value: durationText,
      Icon: Clock,
      mono: true,
    },
    {
      label: td.departureCity,
      value: isPl ? `Z: ${activeOption.cityName}` : `From ${activeOption.cityName}`,
      Icon: MapPin,
      mono: false,
    },
    {
      label: isPl ? "Godzina wyjazdu" : "Departure Time",
      value: departureTimeDisplay,
      Icon: Sunrise,
      mono: true,
    },
    {
      label: isPl ? "Szacowany powrót" : "Estimated Return",
      value: returnDisplay,
      Icon: Sunset,
      mono: true,
    },
    {
      label: td.seasonAvailability,
      value: availableSeasonsSummary,
      Icon: CalendarRange,
      mono: false,
    },
    {
      label: isPl ? "Polecane pory roku" : "Recommended Seasons",
      value: recommendedSeasonsSummary,
      Icon: CalendarRange,
      mono: false,
    },
    {
      label: td.weatherDependency,
      value: weatherMeta.shortLabel,
      Icon: CloudSun,
      mono: false,
    },
    {
      label: isPl ? "Strefa odbioru z hotelu" : "Hotel Pickup Area",
      value: pickupSummary,
      Icon: MapPin,
      mono: false,
    },
    {
      label: td.groupType,
      value: tourTypeLabel,
      Icon: Compass,
      mono: false,
    },
    {
      label: isPl ? "Transport" : "Transport",
      value: transportLabel,
      Icon: Car,
      mono: false,
    },
    {
      label: td.languages,
      value: languagesList,
      Icon: Globe,
      mono: false,
    },
    {
      label: isPl ? "Wyżywienie" : "Meals",
      value: mealsLabel,
      Icon: Utensils,
      mono: false,
    },
    ...(isTwoDay
      ? [
          {
            label: isPl ? "Nocleg" : "Overnight Stay",
            value: isPl
              ? "1 nocleg w obozie na Saharze lub w oazie (trasa 2-dniowa)"
              : "1 night Sahara desert camp / oasis lodge (2-day route)",
            Icon: BedDouble,
            mono: false,
          },
        ]
      : []),
    {
      label: isPl ? "Dla kogo" : "Suitable Travellers",
      value: suitableLabel,
      Icon: Users,
      mono: false,
    },
  ];

  return (
    <section
      aria-label={isPl ? "Szczegóły wycieczki" : "Tour details"}
      data-testid="quick-facts"
      className="border-y border-sand py-6 sm:py-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-sand/80 pb-4">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol">
            {isPl
              ? `Szczegóły wycieczki · Z: ${activeOption.cityName}`
              : `Tour details · From ${activeOption.cityName}`}
          </p>
          <h2 className="mt-1 font-serif text-[1.65rem] sm:text-[1.9rem] font-normal text-ink leading-tight">
            {td.quickFactsTitle}
          </h2>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.06em] uppercase",
            statusMeta.toneClass,
          )}
          title={statusMeta.label}
        >
          <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          <span>{statusMeta.label}</span>
        </span>
      </div>

      {/* Architectural 2-column hairline grid */}
      <dl className="mt-5 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
        {facts.map((fact) => {
          const Icon = fact.Icon;
          return (
            <div
              key={fact.label}
              className="flex items-start gap-3 border-b border-sand/55 pb-3.5 min-w-0"
            >
              <Icon
                className="mt-0.5 h-4 w-4 shrink-0 text-petrol"
                strokeWidth={1.75}
                aria-hidden="true"
              />

              <div className="min-w-0 flex-1">
                <dt className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-slate">
                  {fact.label}
                </dt>
                <dd
                  className={
                    fact.mono
                      ? "mt-1 font-mono text-[13px] font-medium text-ink leading-snug break-words"
                      : "mt-1 text-sm font-medium text-ink leading-snug break-words"
                  }
                >
                  {fact.value}
                </dd>
              </div>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
