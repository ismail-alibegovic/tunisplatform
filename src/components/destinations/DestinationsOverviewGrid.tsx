"use client";

import Image from "next/image";
import { ArrowRight, Check, Compass, MapPin } from "lucide-react";
import { SetActiveHubButton } from "@/components/destinations/SetActiveHubButton";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import type { DestinationDossier } from "@/lib/data";
import { formatPriceEur, pluralizePl } from "@/lib/i18n/formatting";
import type { DepartureHubSlug } from "@/types/domain";
import { cn } from "@/lib/utils";

export interface DestinationHubCardData {
  dossier: DestinationDossier;
  tourCount: number;
  lowestStartingPriceEur: number | null;
  saharaCount: number;
  coastalCount: number;
}

export function DestinationsOverviewGrid({
  hubs,
}: {
  hubs: DestinationHubCardData[];
}) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const { preferredDepartureCity, isHydrated } = useTravelPreferences();
  const activeSlug: DepartureHubSlug = isHydrated
    ? preferredDepartureCity
    : "monastir";

  const flagship = hubs.find((h) => h.dossier.slug === "monastir") ?? hubs[0];
  const secondaryHubs = hubs.filter(
    (h) => h.dossier.slug !== flagship.dossier.slug,
  );

  const formatPickupAreasLabel = (count: number) =>
    isPl
      ? `${count} ${pluralizePl(count, "strefa odbioru", "strefy odbioru", "stref odbioru")}`
      : `${count} pickup ${count === 1 ? "area" : "areas"}`;

  const formatExcursionsBadge = (count: number) =>
    isPl
      ? `${count} ${pluralizePl(count, "wycieczka", "wycieczki", "wycieczek")}`
      : `${count} Excursions`;

  return (
    <div className="space-y-16">
      {/* Flagship Monastir Editorial Spread */}
      <article className="overflow-hidden border-b border-sand pb-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-[5/4] lg:col-span-7 overflow-hidden rounded-[2px] bg-linen">
            {flagship.dossier.heroImagePath && (
              <Image
                src={flagship.dossier.heroImagePath}
                alt={`${flagship.dossier.name} — ${flagship.dossier.region}`}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover"
              />
            )}
            <div className="absolute left-3 top-3 sm:left-4 sm:top-4 flex flex-wrap gap-2">
              <Badge tone="petrol" className="border-none">
                {messages.destinations.primaryHubBadge}
              </Badge>
              {activeSlug === flagship.dossier.slug && (
                <Badge tone="olive" className="bg-ivory/95">
                  <Check className="h-3 w-3" />
                  {messages.destinations.activeHubConfirmed}
                </Badge>
              )}
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-petrol-deep/80 via-petrol-deep/20 to-transparent p-4 sm:p-5">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-aqua">
                {flagship.dossier.coordinates[0].toFixed(2)}°N ·{" "}
                {flagship.dossier.coordinates[1].toFixed(2)}°E
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                01 · {flagship.dossier.region}
              </p>
              <h2 className="type-display-section text-ink">
                {flagship.dossier.name}
              </h2>
              <p className="text-[15px] sm:text-base text-ink/85 leading-[1.68]">
                {flagship.dossier.description}
              </p>
            </div>

            <dl className="grid grid-cols-3 gap-3 border-y border-sand py-4">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                  {isPl ? "Wycieczki" : "Excursions"}
                </dt>
                <dd className="mt-1 font-serif text-2xl sm:text-3xl font-normal text-ink">
                  {flagship.tourCount}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                  {isPl ? "Strefy odbioru" : "Pickup Areas"}
                </dt>
                <dd className="mt-1 font-serif text-2xl sm:text-3xl font-normal text-ink">
                  {flagship.dossier.pickupZones.length}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                  {messages.pricing.from}
                </dt>
                <dd className="mt-1 font-serif text-2xl sm:text-3xl font-normal text-ink">
                  {flagship.lowestStartingPriceEur
                    ? formatPriceEur(flagship.lowestStartingPriceEur, locale)
                    : messages.terminology.priceOnRequest}
                </dd>
              </div>
            </dl>

            <p className="text-xs sm:text-[13px] text-slate leading-relaxed">
              {flagship.dossier.pickupNotes}
            </p>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <LocaleLink
                href={`/destinations/${flagship.dossier.slug}`}
                className={buttonVariants({
                  variant: "primary",
                  size: "md",
                  className: "min-h-[44px] w-full sm:w-auto",
                })}
              >
                <span>
                  {isPl
                    ? `Wycieczki z: ${flagship.dossier.name}`
                    : `Tours from ${flagship.dossier.name}`}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              </LocaleLink>
              <SetActiveHubButton
                citySlug={flagship.dossier.slug}
                cityName={flagship.dossier.name}
                variant="outline"
                size="md"
                className="w-full sm:w-auto"
              />
            </div>
          </div>
        </div>
      </article>

      {/* Remaining 5 Coastal & Capital Hubs */}
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-petrol">
              {isPl ? "Pięć kolejnych miast wyjazdu" : "Five More Departure Cities"}
            </p>
            <h2 className="mt-1.5 type-display-section text-ink">
              {isPl
                ? "Tunis, Hammamet, Mahdia, Susa (Sousse) i Port El Kantaoui"
                : "Tunis, Hammamet, Mahdia, Sousse & Port El Kantaoui"}
            </h2>
          </div>
          <LocaleLink
            href="/build-your-trip"
            className="inline-flex min-h-[44px] items-center gap-1.5 border-b border-petrol/40 pb-1 text-sm font-semibold text-petrol transition-colors hover:border-terracotta hover:text-terracotta"
          >
            <Compass className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>
              {isPl
                ? "Zaplanuj wyjazd z dowolnego miasta"
                : "Plan a multi-day trip from any city"}
            </span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </LocaleLink>
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
          {secondaryHubs.map((hub, idx) => {
            const isActive = activeSlug === hub.dossier.slug;
            return (
              <article
                key={hub.dossier.slug}
                className={cn(
                  "group flex flex-col border-b pb-7 transition-colors",
                  isActive ? "border-olive" : "border-sand",
                )}
              >
                <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-linen">
                  <LocaleLink
                    href={`/destinations/${hub.dossier.slug}`}
                    className="block h-full w-full"
                  >
                    {hub.dossier.heroImagePath && (
                      <Image
                        src={hub.dossier.heroImagePath}
                        alt={`${hub.dossier.name} — ${hub.dossier.region}`}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    )}
                  </LocaleLink>
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 pointer-events-none">
                    <Badge tone="ivory" className="bg-ivory/95 border-none">
                      {formatExcursionsBadge(hub.tourCount)}
                    </Badge>
                    {isActive && (
                      <Badge tone="olive" className="bg-ivory/95">
                        {isPl ? "Wybrane miasto" : "Selected City"}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between pt-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-petrol">
                        0{idx + 2} · {hub.dossier.region}
                      </span>
                    </div>
                    <LocaleLink
                      href={`/destinations/${hub.dossier.slug}`}
                      className="mt-1.5 block"
                    >
                      <h3 className="font-serif text-2xl sm:text-[1.7rem] font-normal text-ink group-hover:text-terracotta transition-colors">
                        {hub.dossier.name}
                      </h3>
                    </LocaleLink>
                    <p className="mt-2 line-clamp-3 text-sm text-slate leading-relaxed">
                      {hub.dossier.description}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3.5 border-t border-sand pt-4">
                    <div className="flex items-center justify-between text-xs text-slate">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        <MapPin className="h-3.5 w-3.5 text-terracotta" />
                        {formatPickupAreasLabel(hub.dossier.pickupZones.length)}
                      </span>
                      <span className="font-mono text-xs text-ink">
                        {hub.lowestStartingPriceEur
                          ? `${messages.pricing.from} ${formatPriceEur(hub.lowestStartingPriceEur, locale)}`
                          : messages.terminology.priceOnRequest}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2 min-[380px]:flex-row min-[380px]:flex-wrap min-[380px]:items-center">
                      <LocaleLink
                        href={`/destinations/${hub.dossier.slug}`}
                        className={buttonVariants({
                          variant: "petrol",
                          size: "sm",
                          className: "min-h-[44px] w-full min-[380px]:flex-1",
                        })}
                      >
                        {isPl
                          ? `Wycieczki: ${hub.dossier.name}`
                          : `Tours from ${hub.dossier.name}`}
                      </LocaleLink>
                      <SetActiveHubButton
                        citySlug={hub.dossier.slug}
                        cityName={hub.dossier.name}
                        variant="outline"
                        size="sm"
                        className="w-full min-[380px]:w-auto"
                      />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
