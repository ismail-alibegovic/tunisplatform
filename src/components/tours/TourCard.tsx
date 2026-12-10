"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { SaveButton } from "@/components/ui/SaveButton";
import { VerificationBadge } from "@/components/ui/VerificationBadge";
import { getCategoryMeta, getDepartureHubMeta } from "@/config/navigation";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatPrice } from "@/lib/currency";
import { getStartingPriceForTour } from "@/lib/pricing";
import { cn, formatDuration } from "@/lib/utils";
import type { DepartureHubSlug, PricingBasis, Tour } from "@/types/domain";

export interface TourCardProps {
  tour: Tour;
  variant?: "editorial" | "compact";
  preferredCitySlug?: DepartureHubSlug;
  showVerification?: boolean;
  priority?: boolean;
  className?: string;
}

const PRICING_BASIS_LABELS: Record<PricingBasis, string> = {
  "per-person": "per person",
  "per-vehicle": "per vehicle",
  "per-group": "per group",
  "on-request": "Price on request",
};

function formatCardDuration(tour: Tour): string {
  if (tour.durationLabel && tour.durationLabel.trim().length > 0) {
    return tour.durationLabel;
  }
  if (tour.durationDays >= 2) {
    return `${tour.durationDays} Days`;
  }
  if (tour.durationHours <= 3) {
    return `Short (${formatDuration(tour.durationHours)})`;
  }
  if (tour.durationHours <= 5.5) {
    return "Half-Day";
  }
  return "Full-Day";
}

function formatDepartureSummary(
  tour: Tour,
  activeCity: DepartureHubSlug,
): { summary: string; departsFromActive: boolean } {
  const departsFromActive = tour.departureCitySlugs.includes(activeCity);
  const activeMeta = getDepartureHubMeta(activeCity);

  if (departsFromActive && activeMeta) {
    const otherCount = tour.departureCitySlugs.length - 1;
    const summary =
      otherCount > 0
        ? `From ${activeMeta.name} · +${otherCount} hub${otherCount > 1 ? "s" : ""}`
        : `From ${activeMeta.name}`;
    return { summary, departsFromActive: true };
  }

  const cityNames = tour.departureCitySlugs
    .slice(0, 2)
    .map((slug) => getDepartureHubMeta(slug)?.name ?? slug);
  const remaining = tour.departureCitySlugs.length - cityNames.length;
  const summary =
    remaining > 0
      ? `From ${cityNames.join(", ")} +${remaining}`
      : `From ${cityNames.join(", ")}`;

  return { summary, departsFromActive: false };
}

export function TourCard({
  tour,
  variant = "editorial",
  preferredCitySlug,
  showVerification = false,
  priority = false,
  className,
}: TourCardProps) {
  const { preferredDepartureCity, isHydrated } = useTravelPreferences();
  const activeCity =
    preferredCitySlug ?? (isHydrated ? preferredDepartureCity : "monastir");

  const coverImage =
    tour.images.find((img) => img.isPrimary) ?? tour.images[0] ?? null;
  const categoryMeta = getCategoryMeta(tour.category);
  const categoryLabel = categoryMeta?.shortName ?? tour.category;
  const durationLabel = formatCardDuration(tour);
  const { summary: departureSummary, departsFromActive } =
    formatDepartureSummary(tour, activeCity);

  const startingPrice = getStartingPriceForTour(
    tour,
    departsFromActive ? activeCity : undefined,
  );

  const hasValidFixedPrice =
    !startingPrice.isOnRequest &&
    startingPrice.amount !== null &&
    startingPrice.amount > 0;

  const fallbackCityName =
    !departsFromActive && startingPrice.citySlug
      ? getDepartureHubMeta(startingPrice.citySlug)?.name ??
        startingPrice.citySlug
      : null;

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
          <Link href={tourHref} className="block h-full w-full">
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
          </Link>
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
              <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2 text-[11px] sm:text-xs text-slate">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.06em] text-charcoal/85 truncate">
                  <Clock
                    className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-terracotta"
                    strokeWidth={1.75}
                  />
                  <span className="truncate">{durationLabel}</span>
                </span>
                <span aria-hidden="true" className="hidden sm:inline text-sand">
                  ·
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

            <Link href={tourHref} className="mt-1.5 sm:mt-2 block">
              <h3 className="line-clamp-2 font-serif text-[0.95rem] sm:text-xl font-medium leading-snug text-charcoal transition-colors group-hover:text-terracotta">
                {tour.title}
              </h3>
            </Link>
            <p className="hidden sm:line-clamp-2 sm:block mt-1.5 text-sm text-slate leading-relaxed">
              {tour.subtitle || tour.summary}
            </p>
          </div>

          <div className="mt-3 sm:mt-4 flex flex-wrap items-end justify-between gap-2 sm:gap-3 border-t border-sand pt-2.5 sm:pt-3">
            <div className="min-w-0">
              {hasValidFixedPrice ? (
                <div className="flex flex-wrap items-baseline gap-x-1 gap-y-0.5">
                  <span className="text-[10px] sm:text-xs uppercase tracking-[0.06em] text-slate">
                    From
                  </span>
                  <span className="font-serif text-base sm:text-xl font-semibold text-charcoal leading-none">
                    {formatPrice(startingPrice.amount, startingPrice.currency)}
                  </span>
                  <span className="text-[11px] sm:text-xs text-slate">
                    {PRICING_BASIS_LABELS[startingPrice.basis]}
                  </span>
                  {fallbackCityName && (
                    <span className="text-[10px] sm:text-[11px] text-mediterranean">
                      (ex {fallbackCityName})
                    </span>
                  )}
                </div>
              ) : (
                <span className="font-serif text-sm sm:text-lg font-medium text-charcoal">
                  Price on request
                </span>
              )}
              {showVerification && (
                <div className="mt-1.5 hidden sm:block">
                  <VerificationBadge status={tour.verificationStatus} compact />
                </div>
              )}
            </div>

            <Link
              href={tourHref}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean transition-colors hover:text-terracotta"
            >
              <span>View itinerary</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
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
      {/* 1. Image + Category Pill + SaveButton */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-linen">
        <Link href={tourHref} className="block h-full w-full">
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
        </Link>
        <div className="absolute left-3 top-3 pointer-events-none">
          <Badge tone="ivory" className="bg-ivory/95">
            {categoryLabel}
          </Badge>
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

      {/* 2. Title + Hook + 3. Hub & Duration Meta + 4. Price & Format */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.06em] text-charcoal/85">
              <Clock className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
              {durationLabel}
            </span>
            <span aria-hidden="true" className="text-sand">
              ·
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin
                className="h-3.5 w-3.5 text-mediterranean"
                strokeWidth={1.75}
              />
              {departureSummary}
            </span>
          </div>

          <Link href={tourHref} className="mt-2 sm:mt-2.5 block">
            <h3 className="line-clamp-2 font-serif text-[1.2rem] sm:text-[1.35rem] font-medium leading-snug text-charcoal transition-colors group-hover:text-terracotta">
              {tour.title}
            </h3>
          </Link>

          <p className="mt-2 line-clamp-2 text-sm text-slate leading-relaxed">
            {tour.subtitle || tour.summary}
          </p>
        </div>

        <div className="mt-4 sm:mt-5 border-t border-sand pt-3.5">
          <div className="flex items-end justify-between gap-3">
            <div>
              {hasValidFixedPrice ? (
                <>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate">
                      From
                    </span>
                    <span className="font-serif text-xl font-semibold text-charcoal leading-none">
                      {formatPrice(startingPrice.amount, startingPrice.currency)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate">
                    {PRICING_BASIS_LABELS[startingPrice.basis]}
                    {fallbackCityName ? ` · ex ${fallbackCityName}` : ""}
                  </p>
                </>
              ) : (
                <>
                  <span className="font-serif text-lg font-medium text-charcoal">
                    Price on request
                  </span>
                  <p className="mt-0.5 text-xs text-slate">
                    Tailored operator quote
                  </p>
                </>
              )}
            </div>

            <Link
              href={tourHref}
              className="inline-flex min-h-11 md:min-h-0 items-center gap-1 px-1 text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean transition-colors hover:text-terracotta"
            >
              <span>Explore</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          {showVerification && (
            <div className="mt-3 pt-2.5 border-t border-sand/60">
              <VerificationBadge status={tour.verificationStatus} compact />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
