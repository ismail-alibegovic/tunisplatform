"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { CompareButton } from "@/components/compare/CompareButton";
import { DayLine } from "@/components/ui/DayLine";
import { InclusionList } from "@/components/ui/InclusionList";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SaveButton } from "@/components/ui/SaveButton";
import type { ActiveLocale } from "@/config/locales";
import { getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import type {
  AvailabilityStatus,
  SeasonSuitability,
} from "@/lib/availability";
import {
  formatDurationBadge,
  formatDurationLocalized,
  formatPriceEur,
  formatSeasonLabel,
} from "@/lib/i18n/formatting";
import { getPageCopy } from "@/lib/i18n/pages";
import { getSiteCopy } from "@/lib/i18n/site";
import { getVipPath, tierOf, vipExtraLabel } from "@/lib/inclusions";
import { calculateBookingPrice, getStartingPriceForTour } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import type { DepartureHubSlug, Tour } from "@/types/domain";

export interface TourCardAvailabilityBadge {
  status: AvailabilityStatus;
  message: string;
}

export interface TourCardProps {
  tour: Tour;
  /** "editorial" is photo-led; "compact" is one row of a timetable. */
  variant?: "editorial" | "compact";
  size?: "md" | "lg";
  preferredCitySlug?: DepartureHubSlug;
  availabilityBadge?: TourCardAvailabilityBadge;
  priority?: boolean;
  /** Frame of the photo, so a grid can vary its rhythm. */
  photoClassName?: string;
  className?: string;
  /** Replaces the cover photo. */
  photo?: { src: string; alt: string };
  /** Carries the chosen party and date to the booking panel. */
  query?: string;
  /** Fit with the chosen season or date; only worth a line when it matters. */
  suitability?: SeasonSuitability;
  /** Spell out the child price when children are travelling. */
  childrenInParty?: boolean;
  party?: { adults: number; children: number };
  /** Open the excursion from the town shown here, since the times depend on it. */
  pinCity?: boolean;
  /** Why this one is suggested. */
  note?: string;
  /** Off where the page puts its own booking button under the card. */
  action?: boolean;
  /** In the VIP section: opens the VIP page and leaves out the comparison. */
  vip?: boolean;
}

const AVAILABILITY_STYLES: Record<AvailabilityStatus, string> = {
  available: "text-olive",
  "on-request": "text-petrol",
  "to-be-confirmed": "text-petrol",
  "out-of-season": "text-accent",
  "sold-out": "text-accent",
  "no-scheduled-departure": "text-accent",
};

/** Only worth a word when the tour does not run all year. */
function seasonNote(tour: Tour, locale: ActiveLocale): string | null {
  // Peak summer is part of summer, so it is not listed on its own.
  const seasons = tour.availableSeasons.filter((s) => s !== "peak-summer");
  if (seasons.length === 0 || seasons.length >= 4) return null;
  return seasons.map((s) => formatSeasonLabel(s, locale, true)).join(", ");
}

export function TourCard({
  tour,
  variant = "editorial",
  size = "md",
  preferredCitySlug,
  availabilityBadge,
  priority = false,
  photoClassName,
  className,
  photo: photoOverride,
  query,
  suitability,
  childrenInParty = false,
  party,
  pinCity = false,
  note,
  action = true,
  vip = false,
}: TourCardProps) {
  const { locale, messages } = useLocale();
  const { preferredDepartureCity, isHydrated } = useTravelPreferences();
  const wantedCity =
    preferredCitySlug ?? (isHydrated ? preferredDepartureCity : "monastir");
  const price = getStartingPriceForTour(tour, wantedCity, locale);
  const option = tour.departureOptions.find(
    (departure) => departure.citySlug === price.citySlug && departure.isAvailable,
  );
  const cityName = option
    ? (getDepartureHubMeta(option.citySlug, locale)?.name ?? option.cityName)
    : null;
  const params = new URLSearchParams(query);
  if (option && (pinCity || params.has("tier")) && !params.has("city")) {
    params.set("city", option.citySlug);
  }

  const cover = photoOverride ?? tour.images.find((i) => i.isPrimary) ?? tour.images[0];
  const href = `${vip ? getVipPath(tour.slug) : `/tours/${tour.slug}`}${params.size ? `?${params}` : ""}`;
  const season = seasonNote(tour, locale);
  const selectedTier = params.get("tier");
  const formats = option?.variants.map(({ tourType }) => tourType) ?? tour.tourTypes;
  const formatLabel =
    selectedTier === "standard"
      ? messages.catalogue.standardOption
      : formats.includes("private")
        ? formats.includes("group")
          ? messages.tourCard.standardAndVip
          : messages.tourCard.vipBadge
        : null;
  const compact = variant === "compact";
  const hasPrice = !price.isOnRequest && price.amount !== null;

  const pricedVariant = option?.variants.find((variant) => variant.id === price.variantId);
  const selectedRule = pricedVariant?.priceRule;
  const quote = selectedRule && party
    ? calculateBookingPrice({ priceRule: selectedRule, ...party, locale })
    : null;
  const partyTotal =
    quote && !quote.capacityExceeded && !quote.belowMinimumParticipants
      ? quote.total
      : null;

  const meta = (
    <p className="text-[15px] text-slate">
      {cityName && <span>{getPageCopy(locale).detail.from} {cityName} · </span>}
      <span data-testid="tour-card-duration" className="font-semibold text-ink">
        {tour.durationDays === 1
          ? formatDurationLocalized(option?.schedule.durationHours ?? tour.durationHours, 1, locale)
          : formatDurationBadge(tour, locale)}
      </span>
      {season && <span> · {season}</span>}
      {formatLabel && <span> · {formatLabel}</span>}
    </p>
  );

  // Lunch and tickets of the package whose price the card shows.
  const shownTier = tierOf(pricedVariant?.tourType ?? formats[0]);
  const vipExtra =
    shownTier === "standard" && selectedTier !== "standard" && formats.includes("private")
      ? vipExtraLabel(tour.slug, locale)
      : null;
  const inclusions = (
    <div className="mt-2">
      <InclusionList slug={tour.slug} tier={shownTier} locale={locale} size="sm" />
      {vipExtra && (
        <p data-testid="tour-card-vip-extra" className="mt-1 text-[13px] font-semibold leading-snug text-petrol">
          {vipExtra}
        </p>
      )}
    </div>
  );

  const reason = note && (
    <p data-testid="tour-card-note" className="mt-1 text-sm font-semibold text-olive">
      {note}
    </p>
  );

  // Child rates are not set yet: say so when children travel, show no figure.
  const childPrice = hasPrice && childrenInParty && (
    <span
      data-testid="tour-card-child-price"
      className="block text-[13px] font-semibold leading-snug text-accent"
    >
      {messages.tourCard.childFrom}
    </span>
  );

  const priceBlock = (
    <p className={cn("shrink-0", compact ? "self-start lg:self-center lg:text-right" : "text-right")}>
      <span
        data-testid="tour-card-price"
        className={cn(
          "block font-extrabold leading-none tracking-[-0.04em]",
          hasPrice ? "text-[1.65rem]" : "max-w-[6.5rem] text-base leading-tight sm:text-lg",
        )}
      >
        {hasPrice
          ? formatPriceEur(price.amount, locale)
          : messages.tourCard.priceOnRequest}
      </span>
      {hasPrice && (
        <span className="mt-1 block text-[13px] leading-snug text-slate">
          {messages.tourCard.perPerson}
        </span>
      )}
      {compact && childPrice}
      {partyTotal !== null && (
        <span data-testid="tour-card-party-total" className="mt-1 block text-sm font-bold text-petrol">
          {getSiteCopy(locale).tripPaths.partyTotal} {formatPriceEur(partyTotal, locale)}
        </span>
      )}
    </p>
  );

  const dayLine = option && (
    <DayLine
      departure={option.schedule.departureTime}
      back={option.schedule.returnTime}
      days={tour.durationDays}
      locale={locale}
      note={false}
    />
  );

  const badge = availabilityBadge && (
    <p
      data-testid="tour-card-availability-badge"
      className={cn(
        "text-[13px] font-semibold",
        AVAILABILITY_STYLES[availabilityBadge.status],
      )}
    >
      {availabilityBadge.message}
    </p>
  );

  const seasonFit = !availabilityBadge?.status.startsWith("out") &&
    (suitability === "heat-caution" || suitability === "ideal") && (
      <p
        data-testid="tour-card-season-fit"
        className={cn(
          "text-[13px] font-semibold",
          suitability === "ideal" ? "text-olive" : "text-accent",
        )}
      >
        {suitability === "ideal"
          ? messages.availability.suitability.ideal
          : messages.availability.suitability.heatCaution}
      </p>
    );

  const photo = cover && (
    <LocaleLink
      href={href}
      tabIndex={-1}
      aria-hidden="true"
      className="absolute inset-0"
    >
      <Image
        src={cover.src}
        alt=""
        fill
        priority={priority}
        sizes={
          compact
            ? "200px"
            : size === "lg"
              ? "(max-width: 767px) 100vw, 58vw"
              : "(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 40vw"
        }
        className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.03]"
      />
    </LocaleLink>
  );

  if (compact) {
    return (
      <article
        className={cn(
          "group grid grid-cols-[6.5rem_1fr_auto] gap-x-4 gap-y-3 border-b border-ink/15 py-5 sm:grid-cols-[9rem_1fr_auto] sm:gap-x-6 lg:grid-cols-[10rem_minmax(0,1.3fr)_minmax(0,1fr)_8.5rem_auto] lg:items-center",
          className,
        )}
      >
        <div
          className={cn(
            "relative aspect-square overflow-hidden rounded-xl bg-linen sm:aspect-[4/3]",
            photoClassName,
          )}
        >
          {photo}
        </div>
        <div className="min-w-0 max-lg:col-span-2">
          <h3 className="text-lg leading-[1.14] sm:text-xl lg:text-[1.4rem]">
            <LocaleLink
              href={href}
              className="transition-colors hover:text-accent"
            >
              {tour.title}
            </LocaleLink>
          </h3>
          <div className="mt-1.5">{meta}</div>
          {inclusions}
          {badge}
          {seasonFit}
          {reason}
        </div>
        <div className="lg:order-1 lg:text-right">{priceBlock}</div>
        <div className="self-start pt-2 lg:self-center lg:pt-0">{dayLine}</div>
        <div className="flex gap-1 self-start lg:order-2 lg:self-center">
          {!vip && (
            <CompareButton slug={tour.slug} title={tour.title} icon className="[&_button]:shadow-none" />
          )}
          <SaveButton
            slug={tour.slug}
            itemType="tour"
            itemTitle={tour.title}
            variant="ghost"
          />
        </div>
      </article>
    );
  }

  return (
    <article className={cn("group flex flex-col", className)}>
      <div
        className={cn(
          "relative overflow-hidden rounded-[1.5rem] bg-linen",
          photoClassName ?? "aspect-[4/3]",
          "max-sm:aspect-[3/2]",
        )}
      >
        {photo}
        <div className="absolute right-3 top-3 z-10 flex items-start gap-2">
          {!vip && <CompareButton slug={tour.slug} title={tour.title} icon />}
          <SaveButton
            slug={tour.slug}
            itemType="tour"
            itemTitle={tour.title}
            variant="overlay"
          />
        </div>
      </div>
      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-5">
          <h3
            className={cn(
              "min-w-0 text-balance max-sm:text-[1.3rem] max-sm:leading-[1.12]",
              size === "lg"
                ? "text-[clamp(1.5rem,2.3vw,2.05rem)] leading-[1.06]"
                : "text-[clamp(1.3rem,1.7vw,1.5rem)] leading-[1.1]",
            )}
          >
            <LocaleLink
              href={href}
              className="transition-colors hover:text-accent"
            >
              {tour.title}
            </LocaleLink>
          </h3>
          {priceBlock}
        </div>
        <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-4">
          {meta}
          {childPrice}
        </div>
        {inclusions}
        {badge}
        {seasonFit}
        {reason}
        <div className="mt-auto pt-4">{dayLine}</div>
        {action && (
          <LocaleLink
            href={href}
            tabIndex={-1}
            aria-hidden="true"
            className="mt-2 inline-flex min-h-11 items-center gap-2 self-start font-bold underline decoration-terracotta decoration-2 underline-offset-[5px] hover:text-accent"
          >
            {price.isOnRequest ? messages.common.requestQuote : messages.common.bookNow}
            <ArrowRight className="h-4 w-4" />
          </LocaleLink>
        )}
      </div>
    </article>
  );
}
