"use client";

import Image from "next/image";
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
import { quoteUnitLabel } from "@/lib/quotePrice";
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
  /** "sm" is the boxed card of the catalogue grid. */
  size?: "sm" | "md" | "lg";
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
  const listedQuote = !hasPrice ? selectedRule?.quotePrice : undefined;
  const quote = selectedRule && party
    ? calculateBookingPrice({ priceRule: selectedRule, ...party, locale })
    : null;
  const partyTotal =
    quote && !quote.capacityExceeded && !quote.belowMinimumParticipants
      ? quote.total
      : null;

  // Lunch and tickets of the package whose price the card shows.
  const shownTier = tierOf(pricedVariant?.tourType ?? formats[0]);
  const vipExtra =
    shownTier === "standard" && selectedTier !== "standard" && formats.includes("private")
      ? vipExtraLabel(tour.slug, locale)
      : null;
  const meta = (
    <p className="text-[15px] text-slate max-sm:text-[13px] max-sm:leading-snug">
      {cityName && <span>{getPageCopy(locale).detail.from} {cityName} · </span>}
      <span data-testid="tour-card-duration" className="font-semibold text-ink">
        {tour.durationDays === 1
          ? formatDurationLocalized(option?.schedule.durationHours ?? tour.durationHours, 1, locale)
          : formatDurationBadge(tour, locale)}
      </span>
      {season && <span> · {season}</span>}
      {/* The VIP line below already names both packages. */}
      {formatLabel && !vipExtra && <span className={cn(!compact && "max-sm:hidden")}> · {formatLabel}</span>}
    </p>
  );

  const inclusions = (
    <div className="mt-1">
      <InclusionList slug={tour.slug} tier={shownTier} locale={locale} line />
      {vipExtra && (
        <p data-testid="tour-card-vip-extra" className="text-[13px] font-semibold leading-snug text-petrol max-sm:hidden">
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

  const childPrice = hasPrice && childrenInParty && (
    <span
      data-testid="tour-card-child-price"
      className="block text-[13px] font-semibold leading-snug text-accent"
    >
      {messages.tourCard.childFrom}
    </span>
  );

  const priceBlock = (
    <p className={cn("shrink-0", compact ? "self-start lg:self-center lg:text-right" : "max-sm:flex max-sm:flex-wrap max-sm:items-baseline max-sm:gap-x-1.5 max-sm:pt-1 sm:text-right")}>
      <span
        data-testid="tour-card-price"
        className={cn(
          "block font-extrabold leading-none tracking-[-0.04em]",
          hasPrice ? cn("text-[1.65rem]", !compact && "max-sm:text-[1.35rem]") : "sm:max-w-[6.5rem] text-base leading-tight sm:text-lg",
        )}
      >
        {hasPrice
          ? formatPriceEur(price.amount, locale)
          : listedQuote ? formatPriceEur(listedQuote.amount, locale) : messages.tourCard.priceOnRequest}
      </span>
      {hasPrice && (
        <span className="mt-1 block text-[13px] leading-snug text-slate">
          {messages.tourCard.perPerson}
        </span>
      )}
      {listedQuote && (
        <span className="mt-1 block text-[13px] leading-snug text-slate">
          {quoteUnitLabel(listedQuote, locale)}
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

  const small = size === "sm";
  return (
    // One row on a phone: photo left, facts right. A card from 640 px on.
    <article
      className={cn(
        "group relative grid min-w-0 grid-cols-[7rem_minmax(0,1fr)] rounded-[1.25rem] bg-paper sm:flex sm:flex-col",
        small ? "overflow-hidden" : "max-sm:overflow-hidden sm:rounded-none sm:bg-transparent",
        className,
      )}
    >
      <div
        className={cn(
          "relative min-h-[8.25rem] overflow-hidden bg-linen",
          small
            ? "sm:aspect-[5/3] sm:min-h-0"
            : cn("sm:min-h-0 sm:rounded-[1.5rem]", photoClassName ?? "sm:aspect-[4/3]", "max-sm:aspect-auto max-sm:h-full"),
        )}
      >
        {photo}
        <div className="absolute right-1.5 top-1.5 z-10 flex items-start gap-1.5 sm:right-2.5 sm:top-2.5">
          {!vip && <CompareButton slug={tour.slug} title={tour.title} icon className="max-sm:hidden" />}
          <SaveButton
            slug={tour.slug}
            itemType="tour"
            itemTitle={tour.title}
            variant="overlay"
          />
        </div>
      </div>
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col p-3 pl-3.5",
          small ? "sm:p-4" : "sm:mt-4 sm:p-0",
        )}
      >
        <h3
            className={cn(
              "text-balance max-sm:line-clamp-3 max-sm:text-[1.02rem] max-sm:leading-[1.18]",
              small
                ? "line-clamp-3 text-[1.1rem] leading-[1.18]"
                : size === "lg"
                  ? "text-[clamp(1.5rem,2.3vw,2.05rem)] leading-[1.06]"
                  : "text-[clamp(1.3rem,1.7vw,1.5rem)] leading-[1.1]",
            )}
          >
            <LocaleLink
              href={href}
              className="transition-colors after:absolute after:inset-0 hover:text-accent"
            >
              {tour.title}
            </LocaleLink>
          </h3>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 sm:mt-1.5">
          {meta}
          {childPrice}
        </div>
        {inclusions}
        {badge}
        {seasonFit}
        {reason}
        <div className={cn("mt-auto flex items-end justify-between gap-3 pt-1 max-sm:flex-col max-sm:items-start max-sm:gap-0 sm:pt-2", !small && "sm:pt-4")}>
          <div className="min-w-0 flex-1 max-sm:[&_[aria-hidden]]:hidden max-sm:[&_p]:mt-0">{dayLine}</div>
          {priceBlock}
        </div>
      </div>
    </article>
  );
}
