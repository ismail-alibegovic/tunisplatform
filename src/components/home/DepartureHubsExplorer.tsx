"use client";

import { ArrowRight, Check, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatToursCount } from "@/lib/i18n/formatting";
import { cn } from "@/lib/utils";
import type { DepartureCity, Tour } from "@/types/domain";

export interface DepartureHubsExplorerProps {
  cities: DepartureCity[];
  tours: Tour[];
}

export function DepartureHubsExplorer({
  cities,
  tours,
}: DepartureHubsExplorerProps) {
  const { locale, messages } = useLocale();
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const activePreference = isHydrated ? preferredDepartureCity : "monastir";

  // Keep Monastir prominent first while showing all 6 departure cities clearly
  const orderedCities = [...cities].sort((a, b) => {
    if (a.isPrimaryHub && !b.isPrimaryHub) return -1;
    if (!a.isPrimaryHub && b.isPrimaryHub) return 1;
    return 0;
  });

  const primaryCity = orderedCities[0];
  const otherCities = orderedCities.slice(1);

  const countToursForCity = (slug: DepartureCity["slug"]) =>
    tours.filter((t) => t.departureCitySlugs.includes(slug)).length;

  const guideLabel = locale === "pl" ? "Przewodnik" : "Destination guide";
  const toursFromPrefix = locale === "pl" ? "Wycieczki z:" : "Tours from";
  const useCityLabel = locale === "pl" ? "Wybierz" : "Use city";
  const activeShortLabel = locale === "pl" ? "Aktywne" : "Active";

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Monastir Primary Departure City Highlight */}
      {primaryCity && (
        <article className="rounded-[4px] border border-terracotta/35 bg-ivory p-5 sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="terracotta">
                  {messages.home.destinations.primaryBadge}
                </Badge>
                <Badge tone="linen">{primaryCity.region}</Badge>
                <span className="font-mono text-xs text-slate">
                  {formatToursCount(countToursForCity(primaryCity.slug), locale)}{" "}
                  {locale === "pl" ? "dostępnych" : "available"}
                </span>
              </div>

              <h3 className="mt-3 font-serif text-2xl sm:text-3xl font-medium text-charcoal text-balance">
                {toursFromPrefix} {primaryCity.name}
              </h3>

              <p className="mt-2 text-sm sm:text-base text-charcoal/80 leading-relaxed">
                {primaryCity.description}
              </p>

              {primaryCity.pickupNotes && (
                <p className="mt-2.5 flex items-start gap-2 text-xs sm:text-sm text-slate leading-relaxed">
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta"
                    strokeWidth={1.75}
                  />
                  <span>{primaryCity.pickupNotes}</span>
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button
                type="button"
                variant={
                  activePreference === primaryCity.slug
                    ? "outline"
                    : "mediterranean"
                }
                size="sm"
                onClick={() => setPreferredDepartureCity(primaryCity.slug)}
                disabled={activePreference === primaryCity.slug}
                className="min-h-[44px] sm:min-h-0"
              >
                {activePreference === primaryCity.slug ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-olive" strokeWidth={2} />
                    <span>{messages.destinations.activeHubConfirmed}</span>
                  </>
                ) : (
                  <span>{messages.destinations.setActiveHubBtn}</span>
                )}
              </Button>

              <LocaleLink
                href={`/destinations/${primaryCity.slug}`}
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "min-h-[44px] sm:min-h-0",
                })}
              >
                <span>{guideLabel}</span>
              </LocaleLink>

              <LocaleLink
                href={`/tours?city=${primaryCity.slug}`}
                className={buttonVariants({
                  variant: "primary",
                  size: "sm",
                  className: "min-h-[44px] sm:min-h-0",
                })}
              >
                <span>
                  {toursFromPrefix} {primaryCity.name}
                </span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </LocaleLink>
            </div>
          </div>
        </article>
      )}

      {/* Remaining 5 Departure Cities — All Visible Without Hiding */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {otherCities.map((city) => {
          const count = countToursForCity(city.slug);
          const isSelected = activePreference === city.slug;

          return (
            <article
              key={city.slug}
              className={cn(
                "flex flex-col justify-between rounded-[4px] border bg-ivory p-5 transition-colors",
                isSelected ? "border-mediterranean" : "border-sand",
              )}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="mediterranean">{city.region}</Badge>
                  <span className="font-mono text-xs text-slate">
                    {formatToursCount(count, locale)}
                  </span>
                </div>

                <h3 className="mt-3 font-serif text-xl sm:text-2xl font-medium text-charcoal">
                  {city.name}
                </h3>

                <p className="mt-2 line-clamp-3 text-sm text-charcoal/80 leading-relaxed">
                  {city.description}
                </p>

                {city.pickupNotes && (
                  <p className="mt-2.5 flex items-start gap-1.5 text-xs text-slate leading-relaxed">
                    <MapPin
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mediterranean"
                      strokeWidth={1.75}
                    />
                    <span className="line-clamp-2">{city.pickupNotes}</span>
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-sand pt-3.5 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <LocaleLink
                    href={`/tours?city=${city.slug}`}
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 font-semibold text-terracotta hover:underline"
                  >
                    <span>
                      {toursFromPrefix} {city.name}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </LocaleLink>
                  <LocaleLink
                    href={`/destinations/${city.slug}`}
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center font-medium text-mediterranean hover:text-terracotta"
                  >
                    <span>{guideLabel}</span>
                  </LocaleLink>
                </div>

                <button
                  type="button"
                  onClick={() => setPreferredDepartureCity(city.slug)}
                  disabled={isSelected}
                  className={cn(
                    "inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 rounded-[2px] px-2 py-1 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors cursor-pointer disabled:cursor-default",
                    isSelected
                      ? "bg-olive/15 text-olive"
                      : "text-slate hover:bg-linen hover:text-charcoal",
                  )}
                >
                  {isSelected ? (
                    <>
                      <Check className="h-3 w-3" strokeWidth={2} />
                      <span>{activeShortLabel}</span>
                    </>
                  ) : (
                    <span>{useCityLabel}</span>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
