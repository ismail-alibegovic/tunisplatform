"use client";

import Image from "next/image";
import { ArrowUpRight, Calendar, Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SaveButton } from "@/components/ui/SaveButton";
import { VerificationBadge } from "@/components/ui/VerificationBadge";
import type { ActiveLocale } from "@/config/locales";
import { getCategoryMeta, getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import type { AvailabilityStatus } from "@/lib/availability";
import {
  formatDurationBadge,
  formatPriceEur,
  formatSeasonLabel,
  pluralizeEn,
  pluralizePl,
} from "@/lib/i18n/formatting";
import type { Messages } from "@/lib/i18n/messages.en";
import { getStartingPriceForTour } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import type { DepartureHubSlug, PricingBasis, Tour } from "@/types/domain";

export interface TourCardAvailabilityBadge {
  status: AvailabilityStatus;
  message: string;
}

export interface TourCardProps {
  tour: Tour;
  variant?: "editorial" | "compact";
  preferredCitySlug?: DepartureHubSlug;
  showVerification?: boolean;
  availabilityBadge?: TourCardAvailabilityBadge;
  priority?: boolean;
  className?: string;
}

const SHORT_MONTHS_BY_LOCALE: Record<ActiveLocale, readonly string[]> = {
  en: [
    "",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ],
  pl: [
    "",
    "sty",
    "lut",
    "mar",
    "kwi",
    "maj",
    "cze",
    "lip",
    "sie",
    "wrz",
    "paź",
    "lis",
    "gru",
  ],
};

const AVAILABILITY_BADGE_STYLES: Record<AvailabilityStatus, string> = {
  available: "border-olive/35 bg-olive/10 text-olive",
  "on-request": "border-mediterranean/35 bg-mediterranean/10 text-mediterranean",
  "to-be-confirmed":
    "border-mediterranean/35 bg-mediterranean/10 text-mediterranean",
  "out-of-season":
    "border-terracotta/40 bg-terracotta/10 text-terracotta-hover",
  "no-scheduled-departure":
    "border-terracotta/40 bg-terracotta/10 text-terracotta-hover",
  "sold-out": "border-terracotta/50 bg-terracotta/15 text-terracotta-hover",
};

function getLocalizedPricingBasis(
  basis: PricingBasis,
  messages: Messages,
): string {
  switch (basis) {
    case "per-person":
      return messages.tourCard.perPerson;
    case "per-vehicle":
      return messages.tourCard.perVehicle;
    case "per-group":
      return messages.tourCard.perGroup;
    case "on-request":
      return messages.tourCard.priceOnRequest;
  }
}

function formatSeasonalIndicator(
  tour: Tour,
  locale: ActiveLocale,
  messages: Messages,
): string {
  const seasons = tour.availableSeasons ?? [];
  const recommended = tour.recommendedSeasons ?? [];
  const months = tour.operatingMonths ?? [];
  const shortMonths = SHORT_MONTHS_BY_LOCALE[locale];

  if (seasons.length > 0 && seasons.length < 4) {
    const primarySeason = recommended.includes("summer")
      ? formatSeasonLabel("summer", locale, true)
      : formatSeasonLabel(seasons[0], locale, true);

    if (months.length > 0 && months.length < 12) {
      const sorted = [...months].sort((a, b) => a - b);
      const start = shortMonths[sorted[0]];
      const end = shortMonths[sorted[sorted.length - 1]];
      if (start && end) {
        return `${primarySeason} · ${start}–${end}`;
      }
    }
    return recommended.includes("summer")
      ? locale === "pl"
        ? "Lato i ciepłe miesiące"
        : "Summer & warm months"
      : primarySeason;
  }

  if (
    recommended.length > 0 &&
    !recommended.includes("summer") &&
    (recommended.includes("autumn") ||
      recommended.includes("winter") ||
      recommended.includes("spring"))
  ) {
    return locale === "pl"
      ? `Cały rok · Najlepiej ${messages.tourCard.offSeasonBadge}`
      : `Year-round · Best ${messages.tourCard.offSeasonBadge}`;
  }

  return messages.tourCard.allYearBadge;
}

function formatDepartureSummary(
  tour: Tour,
  activeCity: DepartureHubSlug,
  locale: ActiveLocale,
  messages: Messages,
): { summary: string; departsFromActive: boolean } {
  const departsFromActive = tour.departureCitySlugs.includes(activeCity);
  const activeMeta = getDepartureHubMeta(activeCity, locale);
  const prefix = messages.nav.fromPrefix;

  if (departsFromActive && activeMeta) {
    const otherCount = tour.departureCitySlugs.length - 1;
    if (otherCount > 0) {
      const cityWord =
        locale === "pl"
          ? pluralizePl(otherCount, "miasto", "miasta", "miast")
          : pluralizeEn(otherCount, "city", "cities");
      return {
        summary: `${prefix} ${activeMeta.name} · +${otherCount} ${cityWord}`,
        departsFromActive: true,
      };
    }
    return {
      summary: `${prefix} ${activeMeta.name}`,
      departsFromActive: true,
    };
  }

  const cityNames = tour.departureCitySlugs
    .slice(0, 2)
    .map((slug) => getDepartureHubMeta(slug, locale)?.name ?? slug);
  const remaining = tour.departureCitySlugs.length - cityNames.length;
  const summary =
    remaining > 0
      ? `${prefix} ${cityNames.join(", ")} +${remaining}`
      : `${prefix} ${cityNames.join(", ")}`;

  return { summary, departsFromActive: false };
}

export function TourCard({
  tour,
  variant = "editorial",
  preferredCitySlug,
  showVerification = false,
  availabilityBadge,
  priority = false,
  className,
}: TourCardProps) {
  const { locale, messages } = useLocale();
  const { preferredDepartureCity, isHydrated } = useTravelPreferences();
  const activeCity =
    preferredCitySlug ?? (isHydrated ? preferredDepartureCity : "monastir");

  const coverImage =
    tour.images.find((img) => img.isPrimary) ?? tour.images[0] ?? null;
  const categoryMeta = getCategoryMeta(tour.category, locale);
  const categoryLabel = categoryMeta?.shortName ?? tour.category;
  const durationBadge = formatDurationBadge(tour, locale);
  const seasonalLabel = formatSeasonalIndicator(tour, locale, messages);
  const { summary: departureSummary } = formatDepartureSummary(
    tour,
    activeCity,
    locale,
    messages,
  );
  const hasVipOption = tour.tourTypes.includes("private");
  const vipAvailableLabel =
    locale === "pl" ? "Dostępna opcja VIP" : "VIP available";

  const startingPrice = getStartingPriceForTour(tour, activeCity, locale);

  const hasValidFixedPrice =
    !startingPrice.isOnRequest &&
    startingPrice.amount !== null &&
    startingPrice.amount > 0;

  const tourHref = `/tours/${tour.slug}`;

  if (variant === "compact") {
    return (
      <article
        className={cn(
          "group relative flex h-full flex-col sm:flex-row overflow-hidden rounded-[4px] border border-sand bg-ivory transition-colors hover:border-charcoal/35",
          className,
        )}
      >
        <div className="relative aspect-[4/3] sm:aspect-[3/2] w-full sm:w-60 sm:shrink-0 overflow-hidden bg-linen">
          <LocaleLink href={tourHref} className="block h-full w-full">
            {coverImage ? (
              <Image
                src={coverImage.src}
                alt={coverImage.alt}
                fill
                priority={priority}
                loading={priority ? "eager" : "lazy"}
                sizes="(max-width: 639px) 50vw, 240px"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-linen text-xs uppercase tracking-[0.1em] text-slate">
                {tour.destinationRegion}
              </div>
            )}
          </LocaleLink>
          <div className="absolute left-2 top-2 sm:left-3 sm:top-3 pointer-events-none">
            <Badge
              tone="ivory"
              className="bg-ivory/95 px-2 py-0.5 text-[10px] sm:text-[11px]"
            >
              {categoryLabel}
            </Badge>
          </div>
          <div className="absolute right-1.5 top-1.5 z-10 sm:hidden">
            <SaveButton
              slug={tour.slug}
              itemType="tour"
              itemTitle={tour.title}
              variant="overlay"
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between p-3 sm:p-5">
          <div className="min-w-0">
            <div className="flex items-start justify-between gap-2 sm:gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-slate">
                <span
                  data-testid="tour-card-duration"
                  className="inline-flex items-center gap-1 rounded-[2px] border border-terracotta/25 bg-terracotta/[0.07] px-1.5 py-0.5 font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.05em] text-charcoal"
                >
                  <Clock
                    className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-terracotta"
                    strokeWidth={1.75}
                  />
                  <span className="truncate">{durationBadge}</span>
                </span>
                <span className="inline-flex min-w-0 items-center gap-1 truncate">
                  <MapPin
                    className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-mediterranean"
                    strokeWidth={1.75}
                  />
                  <span className="truncate">{departureSummary}</span>
                </span>
              </div>
              <SaveButton
                slug={tour.slug}
                itemType="tour"
                itemTitle={tour.title}
                variant="outline"
                className="hidden sm:inline-flex shrink-0"
              />
            </div>

            <LocaleLink href={tourHref} className="mt-1.5 sm:mt-2 block">
              <h3 className="line-clamp-2 font-serif text-[0.95rem] sm:text-xl font-medium leading-snug text-charcoal transition-colors group-hover:text-terracotta">
                {tour.title}
              </h3>
            </LocaleLink>
            <p className="hidden sm:line-clamp-2 sm:block mt-1.5 text-sm text-slate leading-relaxed">
              {tour.subtitle || tour.summary}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-[2px] border border-sand/80 bg-linen/70 px-1.5 py-0.5 text-[10px] sm:text-[11px] text-slate">
                <Calendar
                  className="h-3 w-3 shrink-0 text-mediterranean"
                  strokeWidth={1.75}
                />
                <span>{seasonalLabel}</span>
              </span>
              {hasVipOption && (
                <span className="inline-flex items-center gap-1 rounded-[2px] border border-mediterranean/25 bg-mediterranean/[0.06] px-1.5 py-0.5 text-[10px] sm:text-[11px] font-medium text-mediterranean">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-mediterranean"
                  />
                  <span>{vipAvailableLabel}</span>
                </span>
              )}
              {availabilityBadge && (
                <span
                  data-testid="tour-card-availability-badge"
                  className={cn(
                    "inline-flex items-center rounded-[2px] border px-1.5 py-0.5 text-[10px] sm:text-[11px] font-medium",
                    AVAILABILITY_BADGE_STYLES[availabilityBadge.status],
                  )}
                >
                  {availabilityBadge.message}
                </span>
              )}
            </div>
          </div>

          <div className="mt-3 sm:mt-4 flex flex-wrap items-end justify-between gap-2 sm:gap-3 border-t border-sand pt-2.5 sm:pt-3">
            <div className="min-w-0">
              {hasValidFixedPrice ? (
                <div>
                  <div className="flex flex-wrap items-baseline gap-x-1 gap-y-0.5">
                    <span className="text-[10px] sm:text-xs uppercase tracking-[0.06em] text-slate">
                      {messages.tourCard.from}
                    </span>
                    <span className="font-serif text-base sm:text-xl font-semibold text-charcoal leading-none">
                      {formatPriceEur(startingPrice.amount, locale)}
                    </span>
                    <span className="text-[11px] sm:text-xs text-slate">
                      {getLocalizedPricingBasis(startingPrice.basis, messages)}
                    </span>
                  </div>
                  <p
                    className={cn(
                      "mt-0.5 text-[10px] sm:text-[11px]",
                      startingPrice.matchesRequestedCity
                        ? "text-slate"
                        : "text-mediterranean font-medium",
                    )}
                  >
                    {startingPrice.priceScopeLabel}
                  </p>
                </div>
              ) : (
                <span className="font-serif text-sm sm:text-lg font-medium text-charcoal">
                  {messages.tourCard.priceOnRequest}
                </span>
              )}
              {showVerification && (
                <div className="mt-1.5 hidden sm:block">
                  <VerificationBadge
                    confirmationStatus={tour.confirmationStatus}
                    status={tour.verificationStatus}
                    compact
                  />
                </div>
              )}
            </div>

            <LocaleLink
              href={tourHref}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean transition-colors hover:text-terracotta"
            >
              <span>{messages.tourCard.viewDetails}</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </LocaleLink>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[4px] border border-sand bg-ivory transition-colors hover:border-charcoal/35",
        className,
      )}
    >
      {/* 1. Image + Category Pill + Duration Pill + SaveButton */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-linen">
        <LocaleLink href={tourHref} className="block h-full w-full">
          {coverImage ? (
            <Image
              src={coverImage.src}
              alt={coverImage.alt}
              fill
              priority={priority}
              loading={priority ? "eager" : "lazy"}
              sizes="(max-width: 767px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-linen text-xs uppercase tracking-[0.1em] text-slate">
              {tour.destinationRegion}
            </div>
          )}
        </LocaleLink>
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5 pointer-events-none pr-12">
          <Badge tone="ivory" className="bg-ivory/95">
            {categoryLabel}
          </Badge>
          <span
            data-testid="tour-card-duration"
            className="inline-flex items-center gap-1 rounded-[2px] border border-sand bg-ivory/95 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-charcoal"
          >
            <Clock className="h-3 w-3 text-terracotta" strokeWidth={1.75} />
            <span>{durationBadge}</span>
          </span>
        </div>
        <div className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3 z-10">
          <SaveButton
            slug={tour.slug}
            itemType="tour"
            itemTitle={tour.title}
            variant="overlay"
          />
        </div>
      </div>

      {/* 2. Title + Hook + 3. City, Season & VIP Meta + 4. Price */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-charcoal">
              <Clock className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
              {durationBadge}
            </span>
            <span aria-hidden="true" className="text-sand">
              ·
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin
                className="h-3.5 w-3.5 text-mediterranean shrink-0"
                strokeWidth={1.75}
              />
              {departureSummary}
            </span>
          </div>

          <LocaleLink href={tourHref} className="mt-2 sm:mt-2.5 block">
            <h3 className="line-clamp-2 font-serif text-[1.2rem] sm:text-[1.35rem] font-medium leading-snug text-charcoal transition-colors group-hover:text-terracotta">
              {tour.title}
            </h3>
          </LocaleLink>

          <p className="mt-2 line-clamp-2 text-sm text-slate leading-relaxed">
            {tour.subtitle || tour.summary}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-[2px] border border-sand/80 bg-linen/70 px-2 py-0.5 text-[11px] text-slate">
              <Calendar
                className="h-3 w-3 shrink-0 text-mediterranean"
                strokeWidth={1.75}
              />
              <span>{seasonalLabel}</span>
            </span>
            {hasVipOption && (
              <span className="inline-flex items-center gap-1 rounded-[2px] border border-mediterranean/25 bg-mediterranean/[0.06] px-2 py-0.5 text-[11px] font-medium text-mediterranean">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-mediterranean"
                />
                <span>{vipAvailableLabel}</span>
              </span>
            )}
            {availabilityBadge && (
              <span
                data-testid="tour-card-availability-badge"
                className={cn(
                  "inline-flex items-center rounded-[2px] border px-2 py-0.5 text-[11px] font-medium",
                  AVAILABILITY_BADGE_STYLES[availabilityBadge.status],
                )}
              >
                {availabilityBadge.message}
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 sm:mt-5 border-t border-sand pt-3.5">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              {hasValidFixedPrice ? (
                <>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate">
                      {messages.tourCard.from}
                    </span>
                    <span className="font-serif text-xl font-semibold text-charcoal leading-none">
                      {formatPriceEur(startingPrice.amount, locale)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate">
                    {getLocalizedPricingBasis(startingPrice.basis, messages)}
                    {" · "}
                    <span
                      className={
                        startingPrice.matchesRequestedCity
                          ? undefined
                          : "text-mediterranean font-medium"
                      }
                    >
                      {startingPrice.priceScopeLabel}
                    </span>
                  </p>
                </>
              ) : (
                <>
                  <span className="font-serif text-lg font-medium text-charcoal">
                    {messages.tourCard.priceOnRequest}
                  </span>
                  <p className="mt-0.5 text-xs text-slate">
                    {locale === "pl"
                      ? "Indywidualna wycena organizatora"
                      : "Tailored operator quote"}
                  </p>
                </>
              )}
            </div>

            <LocaleLink
              href={tourHref}
              className="inline-flex min-h-11 md:min-h-0 shrink-0 items-center gap-1 px-1 text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean transition-colors hover:text-terracotta"
            >
              <span>{messages.tourCard.viewDetails}</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </LocaleLink>
          </div>

          {showVerification && (
            <div className="mt-3 pt-2.5 border-t border-sand/60">
              <VerificationBadge
                confirmationStatus={tour.confirmationStatus}
                status={tour.verificationStatus}
                compact
              />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
