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
      className="rounded-[4px] border border-sand bg-linen/70 p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-sand pb-3.5 sm:pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate">
            {isPl
              ? `Szczegóły wycieczki · Z: ${activeOption.cityName}`
              : `Tour details · From ${activeOption.cityName}`}
          </p>
          <h2 className="mt-0.5 font-serif text-xl font-medium text-charcoal">
            {td.quickFactsTitle}
          </h2>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 text-[11px] font-medium tracking-[0.03em]",
            statusMeta.toneClass,
          )}
          title={statusMeta.label}
        >
          <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          <span>{statusMeta.label}</span>
        </span>
      </div>

      {/* Clean 2-column grid on mobile and up */}
      <dl className="mt-4 grid grid-cols-2 gap-x-3.5 gap-y-4 sm:gap-x-6 sm:gap-y-4">
        {facts.map((fact) => {
          const Icon = fact.Icon;
          return (
            <div
              key={fact.label}
              className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3 min-w-0"
            >
              {/* Desktop icon box */}
              <div className="hidden sm:flex mt-0.5 h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-mediterranean">
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </div>

              <div className="min-w-0">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-slate">
                  <Icon
                    className="h-3.5 w-3.5 shrink-0 text-mediterranean sm:hidden"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="break-words leading-snug">{fact.label}</span>
                </dt>
                <dd
                  className={
                    fact.mono
                      ? "mt-0.5 font-mono text-[13px] font-medium text-charcoal leading-snug break-words"
                      : "mt-0.5 text-[13px] sm:text-sm font-medium text-charcoal leading-snug break-words"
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
