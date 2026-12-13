"use client";

import Image from "next/image";
import { ArrowRight, ArrowUpRight, Check, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatToursCount } from "@/lib/i18n/formatting";
import { cn } from "@/lib/utils";
import type { DepartureCity, DepartureHubSlug, Tour } from "@/types/domain";

export interface DepartureHubsExplorerProps {
  cities: DepartureCity[];
  tours: Tour[];
}

const CITY_IMAGES: Record<DepartureHubSlug, string> = {
  monastir: "/images/hero/hero-monastir-ribat.webp",
  tunis: "/images/hero/hero-sidi-bou-said.webp",
  hammamet: "/images/destinations/hammamet-kasbah-medina.webp",
  mahdia: "/images/destinations/mahdia-skifa-el-kahla.webp",
  sousse: "/images/destinations/sousse-ribat-medina.webp",
  "port-el-kantaoui": "/images/destinations/port-el-kantaoui-marina.webp",
};

export function DepartureHubsExplorer({
  cities,
  tours,
}: DepartureHubsExplorerProps) {
  const { locale, messages } = useLocale();
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const activePreference = isHydrated ? preferredDepartureCity : "monastir";

  // Keep Monastir flagship first, followed by the 5 companion departure hubs
  const orderedCities = [...cities].sort((a, b) => {
    if (a.isPrimaryHub && !b.isPrimaryHub) return -1;
    if (!a.isPrimaryHub && b.isPrimaryHub) return 1;
    return 0;
  });

  const primaryCity = orderedCities[0];
  const otherCities = orderedCities.slice(1);

  const countToursForCity = (slug: DepartureCity["slug"]) =>
    tours.filter((t) => t.departureCitySlugs.includes(slug)).length;

  const guideLabel = locale === "pl" ? "Przewodnik" : "City guide";
  const toursFromPrefix = locale === "pl" ? "Wycieczki z:" : "Tours from";
  const useCityLabel = locale === "pl" ? "Ustaw bazę" : "Set base";
  const activeShortLabel = locale === "pl" ? "Aktywne" : "Active";

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Monastir Flagship Panoramic Showcase */}
      {primaryCity && (
        <article className="grid grid-cols-1 overflow-hidden rounded-[4px] border border-sand bg-ivory lg:grid-cols-12">
          <div className="relative aspect-[16/10] lg:aspect-auto lg:min-h-[340px] lg:col-span-6 overflow-hidden bg-petrol-deep">
            <Image
              src={CITY_IMAGES[primaryCity.slug]}
              alt={primaryCity.name}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-petrol-deep/65 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
              <Badge tone="terracotta" className="bg-terracotta text-ivory border-terracotta">
                {messages.home.destinations.primaryBadge}
              </Badge>
              <span className="rounded-[2px] bg-petrol-deep/85 px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] text-aqua">
                {primaryCity.coordinates[0].toFixed(2)}°N ·{" "}
                {primaryCity.coordinates[1].toFixed(2)}°E
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between p-5 sm:p-8 lg:col-span-6 lg:p-10">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand pb-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-petrol">
                  {primaryCity.region}
                </span>
                <span className="font-mono text-xs font-medium text-terracotta-hover">
                  {formatToursCount(countToursForCity(primaryCity.slug), locale)}
                </span>
              </div>

              <h3 className="mt-4 font-serif text-3xl sm:text-4xl font-normal text-ink text-balance">
                {toursFromPrefix}{" "}
                <span className="italic">{primaryCity.name}</span>
              </h3>

              <p className="mt-3 text-sm sm:text-base text-ink/80 leading-relaxed">
                {primaryCity.description}
              </p>

              {primaryCity.pickupNotes && (
                <p className="mt-3 flex items-start gap-2 text-xs sm:text-sm text-slate leading-relaxed">
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta"
                    strokeWidth={1.75}
                  />
                  <span>{primaryCity.pickupNotes}</span>
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-sand pt-5">
              <LocaleLink
                href={`/tours?city=${primaryCity.slug}`}
                className={buttonVariants({
                  variant: "primary",
                  size: "md",
                  className: "min-h-[44px] sm:min-h-0",
                })}
              >
                <span>
                  {toursFromPrefix} {primaryCity.name}
                </span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </LocaleLink>

              <LocaleLink
                href={`/destinations/${primaryCity.slug}`}
                className={buttonVariants({
                  variant: "outline",
                  size: "md",
                  className: "min-h-[44px] sm:min-h-0",
                })}
              >
                <span>{guideLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </LocaleLink>

              <Button
                type="button"
                variant={
                  activePreference === primaryCity.slug ? "ghost" : "petrol"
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
            </div>
          </div>
        </article>
      )}

      {/* 5-City Architectural Horizontal Strip (Tunis, Hammamet, Mahdia, Sousse, Port El Kantaoui) */}
      <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 snap-x snap-mandatory scroll-pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-0 lg:divide-x lg:divide-sand lg:overflow-visible lg:rounded-[4px] lg:border lg:border-sand lg:bg-ivory lg:px-0 lg:pb-0">
        {otherCities.map((city) => {
          const count = countToursForCity(city.slug);
          const isSelected = activePreference === city.slug;

          return (
            <article
              key={city.slug}
              className={cn(
                "group flex w-[76vw] max-w-[285px] shrink-0 snap-start flex-col justify-between rounded-[4px] border border-sand bg-ivory p-4 transition-colors lg:w-auto lg:max-w-none lg:rounded-none lg:border-0 lg:p-5",
                isSelected && "bg-linen/50",
              )}
            >
              <div>
                <LocaleLink
                  href={`/destinations/${city.slug}`}
                  className="relative block aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-petrol-deep"
                >
                  <Image
                    src={CITY_IMAGES[city.slug]}
                    alt={city.name}
                    fill
                    sizes="(max-width: 1024px) 76vw, 20vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </LocaleLink>

                <div className="mt-3.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-petrol">
                    {formatToursCount(count, locale)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreferredDepartureCity(city.slug)}
                    disabled={isSelected}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] transition-colors cursor-pointer disabled:cursor-default",
                      isSelected
                        ? "bg-olive/15 text-olive"
                        : "text-slate hover:bg-linen hover:text-ink",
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

                <h3 className="mt-1.5 font-serif text-2xl font-normal text-ink">
                  <LocaleLink
                    href={`/destinations/${city.slug}`}
                    className="hover:text-terracotta transition-colors"
                  >
                    {city.name}
                  </LocaleLink>
                </h3>
                <p className="mt-0.5 font-mono text-[10px] text-slate">
                  {city.region}
                </p>
                <p className="mt-2 line-clamp-3 text-xs text-ink/75 leading-relaxed">
                  {city.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-sand pt-3 text-xs">
                <LocaleLink
                  href={`/tours?city=${city.slug}`}
                  className="inline-flex min-h-[40px] lg:min-h-0 items-center gap-1 font-semibold text-terracotta-hover hover:underline"
                >
                  <span>
                    {locale === "pl" ? "Wycieczki" : "Excursions"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </LocaleLink>
                <LocaleLink
                  href={`/destinations/${city.slug}`}
                  className="inline-flex min-h-[40px] lg:min-h-0 items-center font-medium text-petrol hover:text-terracotta"
                >
                  <span>{guideLabel}</span>
                </LocaleLink>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
