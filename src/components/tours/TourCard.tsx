"use client";

import Image from "next/image";
import { CompareButton } from "@/components/compare/CompareButton";
import { DayLine } from "@/components/ui/DayLine";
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
import { calculateBookingPrice, getChildUnitPrice, getStartingPriceForTour } from "@/lib/pricing";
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
  const href = `/tours/${tour.slug}${params.size ? `?${params}` : ""}`;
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

  const selectedRule = option?.variants.find((variant) => variant.id === price.variantId)?.priceRule;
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

  const reason = note && (
    <p data-testid="tour-card-note" className="mt-1 text-sm font-semibold text-olive">
      {note}
    </p>
  );

  const priceBlock = (
    <p className={cn("shrink-0", compact ? "lg:text-right" : "text-right max-lg:max-w-[48%]")}>
      <span
        data-testid="tour-card-price"
        className={cn(
          "block font-extrabold leading-none tracking-[-0.04em]",
          hasPrice ? "text-[1.65rem]" : "text-lg",
        )}
      >
        {hasPrice
          ? formatPriceEur(price.amount, locale)
          : messages.tourCard.priceOnRequest}
      </span>
      <span className="mt-1 block text-[13px] leading-snug text-slate">
        {hasPrice && (
          <>
            {messages.tourCard.perPerson} · {getSiteCopy(locale).demo.rates}
            <span
              data-testid="tour-card-child-price"
              className={cn(
                "block font-semibold",
                childrenInParty ? "text-accent" : "text-slate",
              )}
            >
              {messages.tourCard.childFrom}{" "}
              {formatPriceEur(getChildUnitPrice(price.amount), locale)}
            </span>
          </>
        )}
      </span>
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
          "group grid grid-cols-[6.5rem_1fr] gap-x-4 gap-y-3 border-b border-sand py-5 sm:grid-cols-[9rem_1fr_auto] sm:gap-x-6 lg:grid-cols-[10rem_minmax(0,1.3fr)_minmax(0,1fr)_8.5rem_auto] lg:items-center",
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
        <div className="min-w-0">
          <h3 className="text-xl leading-[1.1] lg:text-[1.4rem]">
            <LocaleLink
              href={href}
              className="transition-colors hover:text-accent"
            >
              {tour.title}
            </LocaleLink>
          </h3>
          <div className="mt-1.5">{meta}</div>
          {badge}
          {seasonFit}
          {reason}
          <CompareButton slug={tour.slug} title={tour.title} />
        </div>
        <div className="col-span-2 sm:col-span-1 sm:col-start-2 lg:col-start-auto">
          {dayLine}
        </div>
        <div className="col-span-2 flex items-center justify-between gap-4 sm:col-span-1 sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:flex-col sm:items-end lg:contents">
          {priceBlock}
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
    <article className={cn("group flex flex-col max-sm:overflow-hidden max-sm:rounded-[1.4rem] max-sm:border max-sm:border-sand/80 max-sm:bg-[#fffcf7] max-sm:shadow-[0_10px_26px_-22px_rgba(4,42,48,0.6)]", className)}>
      <div
        className={cn(
          "relative overflow-hidden rounded-[1.5rem] bg-linen max-sm:aspect-[1.7/1] max-sm:rounded-none",
          photoClassName ?? "aspect-[4/3]",
        )}
      >
        {photo}
        <div className="absolute right-3 top-3 z-10">
          <SaveButton
            slug={tour.slug}
            itemType="tour"
            itemTitle={tour.title}
            variant="overlay"
          />
        </div>
      </div>
      <div className="mt-5 flex flex-1 flex-col max-sm:mt-0 max-sm:p-4">
        <h3
          className={cn(
            "max-w-[18em] leading-[1.06] max-sm:max-w-full max-sm:text-[1.28rem] max-sm:leading-tight",
            size === "lg"
              ? "text-[clamp(1.6rem,2.7vw,2.4rem)] leading-[1.04]"
              : "text-[clamp(1.4rem,1.9vw,1.7rem)] leading-[1.08]",
          )}
        >
          <LocaleLink
            href={href}
            className="transition-colors hover:text-accent"
          >
            {tour.title}
          </LocaleLink>
        </h3>
        <div className="mt-2">{meta}</div>
        {badge}
        {seasonFit}
        {reason}
        <div className="mt-auto flex items-end gap-5 pt-4 max-sm:mt-3 max-sm:gap-3 max-sm:border-t max-sm:border-sand/70 max-sm:pt-3">
          {dayLine}
          {priceBlock}
        </div>
        <CompareButton
          slug={tour.slug}
          title={tour.title}
          className="mt-2 max-sm:-mb-2 max-sm:mt-1"
        />
      </div>
    </article>
  );
}
