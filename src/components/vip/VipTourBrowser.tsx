"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowUpRight,
  Car,
  Clock,
  MapPin,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SaveButton } from "@/components/ui/SaveButton";
import type { DepartureHubMeta } from "@/config/navigation";
import { getCategoryMeta, getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  formatDurationBadge,
  formatPriceEur,
  pluralizeEn,
  pluralizePl,
} from "@/lib/i18n/formatting";
import { getPricingBasisLabel } from "@/lib/terminology";
import { cn } from "@/lib/utils";
import type {
  DepartureHubSlug,
  Tour,
  TourDepartureOption,
  TourVariant,
} from "@/types/domain";

export interface VipTourBrowserProps {
  tours: Tour[];
  hubs: DepartureHubMeta[];
}

type VipDurationFilter = "all" | "short-half" | "full-day" | "two-day";

interface ResolvedVipVariantInfo {
  option: TourDepartureOption;
  variant: TourVariant;
  matchesRequestedCity: boolean;
  amount: number | null;
  isOnRequest: boolean;
  scopeLabel: string;
}

function resolveVipVariantForCity(
  tour: Tour,
  cityFilter: DepartureHubSlug | "all",
  locale: "en" | "pl",
): ResolvedVipVariantInfo | null {
  const candidates = tour.departureOptions.filter((opt) =>
    opt.variants.some((v) => v.tourType === "private"),
  );
  if (candidates.length === 0) return null;

  const exactOption =
    cityFilter !== "all"
      ? candidates.find((opt) => opt.citySlug === cityFilter && opt.isAvailable)
      : undefined;

  const matchesRequestedCity = cityFilter === "all" || Boolean(exactOption);
  const searchPool = exactOption ? [exactOption] : candidates;

  let bestFixed: {
    option: TourDepartureOption;
    variant: TourVariant;
    amount: number;
  } | null = null;
  let fallbackOnRequest: {
    option: TourDepartureOption;
    variant: TourVariant;
  } | null = null;

  for (const option of searchPool) {
    for (const variant of option.variants) {
      if (variant.tourType !== "private") continue;
      const rule = variant.priceRule;
      const amt =
        rule.basis === "per-person" ? rule.adultPrice : rule.flatPrice;
      if (rule.basis === "on-request" || amt === null || amt <= 0) {
        if (!fallbackOnRequest) {
          fallbackOnRequest = { option, variant };
        }
        continue;
      }
      if (!bestFixed || amt < bestFixed.amount) {
        bestFixed = { option, variant, amount: amt };
      }
    }
  }

  if (bestFixed) {
    const cityName =
      getDepartureHubMeta(bestFixed.option.citySlug, locale)?.name ??
      bestFixed.option.cityName;
    const scopeLabel =
      cityFilter !== "all" && matchesRequestedCity
        ? locale === "pl"
          ? `Z: ${cityName}`
          : `From ${cityName}`
        : locale === "pl"
          ? `Najniższa cena VIP (${cityName})`
          : `Lowest VIP rate (${cityName})`;

    return {
      option: bestFixed.option,
      variant: bestFixed.variant,
      matchesRequestedCity,
      amount: bestFixed.amount,
      isOnRequest: false,
      scopeLabel,
    };
  }

  if (fallbackOnRequest) {
    return {
      option: fallbackOnRequest.option,
      variant: fallbackOnRequest.variant,
      matchesRequestedCity,
      amount: null,
      isOnRequest: true,
      scopeLabel:
        locale === "pl" ? "Cena na zapytanie" : "Price on request",
    };
  }

  return null;
}

export function VipTourBrowser({ tours, hubs }: VipTourBrowserProps) {
  const { locale, messages } = useLocale();
  const {
    preferredDepartureCity,
    setPreferredDepartureCity,
    isHydrated,
  } = useTravelPreferences();

  const [cityFilter, setCityFilter] = useState<DepartureHubSlug | "all" | null>(
    null,
  );
  const [durationFilter, setDurationFilter] =
    useState<VipDurationFilter>("all");

  const activeCityFilter: DepartureHubSlug | "all" =
    cityFilter ?? (isHydrated ? preferredDepartureCity : "monastir");

  const filteredTours = useMemo(() => {
    return tours.filter((tour) => {
      if (
        activeCityFilter !== "all" &&
        !tour.departureCitySlugs.includes(activeCityFilter)
      ) {
        return false;
      }
      if (durationFilter === "short-half") {
        return tour.durationDays === 1 && tour.durationHours <= 5.5;
      }
      if (durationFilter === "full-day") {
        return tour.durationDays === 1 && tour.durationHours > 5.5;
      }
      if (durationFilter === "two-day") {
        return tour.durationDays >= 2;
      }
      return true;
    });
  }, [tours, activeCityFilter, durationFilter]);

  const handleSelectCity = (slug: DepartureHubSlug | "all") => {
    setCityFilter(slug);
    if (slug !== "all") {
      setPreferredDepartureCity(slug);
    }
  };

  const handlePreselectForQuote = (tourSlug: string) => {
    const cityForForm: DepartureHubSlug =
      activeCityFilter === "all" ? "monastir" : activeCityFilter;
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("tunaya:vip-preselect", {
          detail: { tourSlug, citySlug: cityForForm },
        }),
      );
      const target = document.getElementById("vip-enquiry");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  const durationTabs: { id: VipDurationFilter; label: string }[] = [
    {
      id: "all",
      label: messages.catalogue.allDurations,
    },
    {
      id: "short-half",
      label:
        locale === "pl" ? "Krótkie i półdniowe" : "Short & Half-Day",
    },
    {
      id: "full-day",
      label: locale === "pl" ? "Cały dzień" : "Full Day",
    },
    {
      id: "two-day",
      label: locale === "pl" ? "Dwudniowa Sahara" : "Two-Day Sahara",
    },
  ];

  const countLabel =
    locale === "pl"
      ? `${filteredTours.length} ${pluralizePl(filteredTours.length, "wycieczka VIP", "wycieczki VIP", "wycieczek VIP")}`
      : `${filteredTours.length} VIP ${pluralizeEn(filteredTours.length, "experience", "experiences")}`;

  return (
    <section
      id="vip-excursions"
      className="py-12 sm:py-16 border-b border-sand bg-ivory"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-mediterranean">
              {messages.terminology.vipExperience}
            </p>
            <h2 className="mt-2 font-serif type-display-section font-medium text-charcoal">
              {messages.vip.toursTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate leading-relaxed">
              {messages.vip.toursSubtitle}
            </p>
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-slate shrink-0">
            {countLabel}
          </p>
        </div>

        {/* Departure City Filter Strip across all 6 hubs */}
        <div className="mt-7 rounded-[4px] border border-sand bg-linen/60 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-slate">
              <MapPin
                className="h-3.5 w-3.5 text-mediterranean"
                strokeWidth={1.75}
              />
              {messages.catalogue.departureCityLabel}
            </span>
            <span className="text-xs text-slate">
              {messages.nav.preferredDepartureHint}
            </span>
          </div>

          <div
            role="group"
            aria-label={messages.catalogue.departureCityLabel}
            className="flex flex-wrap gap-2"
          >
            {hubs.map((hub) => {
              const active = activeCityFilter === hub.slug;
              return (
                <button
                  key={hub.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectCity(hub.slug)}
                  className={cn(
                    "inline-flex min-h-11 md:min-h-9 items-center gap-1.5 rounded-[3px] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "border-mediterranean bg-mediterranean text-ivory"
                      : "border-sand bg-ivory text-charcoal hover:border-mediterranean/50 hover:bg-linen",
                  )}
                >
                  <span>{hub.name}</span>
                  {hub.isPrimary && (
                    <span
                      className={cn(
                        "rounded-[2px] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em]",
                        active
                          ? "bg-ivory/20 text-ivory"
                          : "bg-terracotta/12 text-terracotta-hover",
                      )}
                    >
                      {locale === "pl" ? "Główna" : "Primary"}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={activeCityFilter === "all"}
              onClick={() => handleSelectCity("all")}
              className={cn(
                "inline-flex min-h-11 md:min-h-9 items-center rounded-[3px] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                activeCityFilter === "all"
                  ? "border-charcoal bg-charcoal text-ivory"
                  : "border-sand bg-ivory text-slate hover:text-charcoal hover:bg-linen",
              )}
            >
              {messages.nav.allCities}
            </button>
          </div>

          {/* Duration sub-filter */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-sand/80">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-slate mr-1">
              <Clock className="h-3 w-3 text-terracotta" strokeWidth={1.75} />
              {messages.catalogue.durationLabel}:
            </span>
            {durationTabs.map((tab) => {
              const active = durationFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDurationFilter(tab.id)}
                  className={cn(
                    "inline-flex min-h-9 items-center rounded-[2px] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "border-terracotta bg-terracotta/10 text-terracotta-hover"
                      : "border-sand bg-ivory text-slate hover:text-charcoal",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid of VIP Excursions */}
        {filteredTours.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title={messages.catalogue.noResultsTitle}
              description={messages.catalogue.noResultsBody}
              actionLabel={messages.catalogue.clearFilters}
              onAction={() => {
                setCityFilter("all");
                setDurationFilter("all");
              }}
            />
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredTours.map((tour) => {
              const coverImage =
                tour.images.find((img) => img.isPrimary) ?? tour.images[0];
              const categoryLabel =
                getCategoryMeta(tour.category, locale)?.shortName ??
                tour.category;
              const durationBadge = formatDurationBadge(tour, locale);
              const vipInfo = resolveVipVariantForCity(
                tour,
                activeCityFilter,
                locale,
              );
              const hasFixedVipPrice =
                vipInfo !== null &&
                !vipInfo.isOnRequest &&
                vipInfo.amount !== null &&
                vipInfo.amount > 0;

              const detailHref =
                activeCityFilter !== "all"
                  ? `/tours/${tour.slug}?city=${activeCityFilter}&type=private`
                  : `/tours/${tour.slug}?type=private`;

              const cityNames = tour.departureCitySlugs
                .slice(0, 3)
                .map((s) => getDepartureHubMeta(s, locale)?.name ?? s)
                .join(", ");
              const extraCitiesCount = tour.departureCitySlugs.length - 3;

              return (
                <article
                  key={tour.id}
                  className="group flex h-full flex-col overflow-hidden rounded-[4px] border border-sand bg-ivory transition-colors hover:border-mediterranean/50"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-linen">
                    <LocaleLink
                      href={detailHref}
                      className="block h-full w-full"
                    >
                      {coverImage && (
                        <Image
                          src={coverImage.src}
                          alt={coverImage.alt}
                          fill
                          sizes="(max-width: 767px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      )}
                    </LocaleLink>
                    <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5 pr-12 pointer-events-none">
                      <Badge tone="ivory" className="bg-ivory/95">
                        {categoryLabel}
                      </Badge>
                      <span className="inline-flex items-center gap-1 rounded-[2px] border border-sand bg-ivory/95 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-charcoal">
                        <Clock
                          className="h-3 w-3 text-terracotta"
                          strokeWidth={1.75}
                        />
                        {durationBadge}
                      </span>
                    </div>
                    <div className="absolute right-2.5 top-2.5 z-10">
                      <SaveButton
                        slug={tour.slug}
                        itemType="tour"
                        itemTitle={tour.title}
                        variant="overlay"
                      />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate">
                        <span className="inline-flex items-center gap-1">
                          <MapPin
                            className="h-3.5 w-3.5 text-mediterranean shrink-0"
                            strokeWidth={1.75}
                          />
                          <span>
                            {cityNames}
                            {extraCitiesCount > 0 ? ` +${extraCitiesCount}` : ""}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-[2px] border border-mediterranean/25 bg-mediterranean/[0.06] px-2 py-0.5 text-[11px] font-medium text-mediterranean">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-mediterranean"
                          />
                          {messages.terminology.vipOption}
                        </span>
                      </div>

                      <LocaleLink
                        href={detailHref}
                        className="mt-2.5 block"
                      >
                        <h3 className="line-clamp-2 font-serif text-[1.2rem] sm:text-[1.3rem] font-medium leading-snug text-charcoal transition-colors group-hover:text-terracotta">
                          {tour.title}
                        </h3>
                      </LocaleLink>

                      <p className="mt-2 line-clamp-2 text-sm text-slate leading-relaxed">
                        {tour.subtitle || tour.summary}
                      </p>

                      {vipInfo && (
                        <div className="mt-3.5 rounded-[3px] border border-sand bg-linen/60 p-3 text-xs space-y-1.5">
                          <p className="font-semibold text-charcoal">
                            {vipInfo.variant.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate">
                            {vipInfo.variant.vehicleLabel && (
                              <span className="inline-flex items-center gap-1">
                                <Car
                                  className="h-3.5 w-3.5 text-mediterranean shrink-0"
                                  strokeWidth={1.75}
                                />
                                <span>{vipInfo.variant.vehicleLabel}</span>
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <Users
                                className="h-3.5 w-3.5 text-terracotta shrink-0"
                                strokeWidth={1.75}
                              />
                              <span>
                                {locale === "pl"
                                  ? `Do ${vipInfo.variant.priceRule.maxParticipants} osób`
                                  : `Up to ${vipInfo.variant.priceRule.maxParticipants} guests`}
                              </span>
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 border-t border-sand pt-3.5 space-y-3">
                      <div className="flex items-end justify-between gap-2">
                        <div>
                          {hasFixedVipPrice && vipInfo ? (
                            <>
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate">
                                  {messages.tourCard.from}
                                </span>
                                <span className="font-serif text-xl font-semibold text-charcoal leading-none">
                                  {formatPriceEur(vipInfo.amount, locale)}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-slate">
                                {getPricingBasisLabel(
                                  vipInfo.variant.priceRule.basis,
                                  locale,
                                )}
                                {" · "}
                                <span className="text-mediterranean font-medium">
                                  {vipInfo.scopeLabel}
                                </span>
                              </p>
                            </>
                          ) : (
                            <>
                              <span className="font-serif text-lg font-medium text-charcoal">
                                {messages.terminology.priceOnRequest}
                              </span>
                              <p className="mt-0.5 text-xs text-slate">
                                {locale === "pl"
                                  ? "Indywidualna wycena organizatora"
                                  : "Quoted directly by local operator"}
                              </p>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <LocaleLink
                          href={detailHref}
                          className={buttonVariants({
                            variant: "mediterranean",
                            size: "sm",
                            className: "flex-1 justify-center",
                          })}
                        >
                          <span>
                            {locale === "pl"
                              ? "Zobacz opcję VIP"
                              : "View VIP Option"}
                          </span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5"
                            strokeWidth={1.75}
                          />
                        </LocaleLink>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePreselectForQuote(tour.slug)}
                          className="shrink-0"
                        >
                          {locale === "pl" ? "Zapytaj" : "Enquire"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
