"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Compass, MapPin } from "lucide-react";
import { SetActiveHubButton } from "@/components/destinations/SetActiveHubButton";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import type { DestinationDossier } from "@/lib/data";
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
  const { preferredDepartureCity, isHydrated } = useTravelPreferences();
  const activeSlug: DepartureHubSlug = isHydrated
    ? preferredDepartureCity
    : "monastir";

  const flagship = hubs.find((h) => h.dossier.slug === "monastir") ?? hubs[0];
  const secondaryHubs = hubs.filter(
    (h) => h.dossier.slug !== flagship.dossier.slug,
  );

  return (
    <div className="space-y-12">
      {/* Flagship Monastir Spotlight */}
      <article className="overflow-hidden rounded-[4px] border border-sand bg-ivory">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="relative min-h-[280px] sm:min-h-[360px] lg:col-span-7 bg-linen">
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
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <Badge tone="charcoal">Primary Departure Hub</Badge>
              {activeSlug === flagship.dossier.slug && (
                <Badge tone="olive" className="bg-ivory text-olive">
                  <Check className="h-3 w-3" />
                  Your Active Hub
                </Badge>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                {flagship.dossier.region}
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-charcoal">
                {flagship.dossier.name}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-charcoal/85 leading-relaxed">
                {flagship.dossier.description}
              </p>

              <dl className="mt-6 grid grid-cols-3 gap-3 border-y border-sand py-4">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                    Excursions
                  </dt>
                  <dd className="mt-1 font-serif text-2xl font-semibold text-charcoal">
                    {flagship.tourCount}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                    Pickup Zones
                  </dt>
                  <dd className="mt-1 font-serif text-2xl font-semibold text-charcoal">
                    {flagship.dossier.pickupZones.length}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                    From
                  </dt>
                  <dd className="mt-1 font-serif text-2xl font-semibold text-charcoal">
                    {flagship.lowestStartingPriceEur
                      ? `€${flagship.lowestStartingPriceEur}`
                      : "Quote"}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 text-xs text-slate leading-relaxed">
                {flagship.dossier.pickupNotes}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={`/destinations/${flagship.dossier.slug}`}
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                <span>Open Monastir Hub Guide</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
              <SetActiveHubButton
                citySlug={flagship.dossier.slug}
                cityName={flagship.dossier.name}
                variant="outline"
                size="md"
              />
            </div>
          </div>
        </div>
      </article>

      {/* Remaining 5 Coastal & Capital Hubs */}
      <div>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-mediterranean">
              Five Regional Gateways
            </p>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-charcoal">
              All Coastal &amp; Capital Departure Cities
            </h2>
          </div>
          <Link
            href="/build-your-trip"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-mediterranean hover:text-terracotta"
          >
            <Compass className="h-4 w-4" strokeWidth={1.75} />
            <span>Plan a multi-day trip from any hub →</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {secondaryHubs.map((hub) => {
            const isActive = activeSlug === hub.dossier.slug;
            return (
              <article
                key={hub.dossier.slug}
                className={cn(
                  "group flex flex-col overflow-hidden rounded-[4px] border bg-ivory transition-colors",
                  isActive
                    ? "border-olive"
                    : "border-sand hover:border-charcoal/35",
                )}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-linen">
                  <Link
                    href={`/destinations/${hub.dossier.slug}`}
                    className="block h-full w-full"
                  >
                    {hub.dossier.heroImagePath && (
                      <Image
                        src={hub.dossier.heroImagePath}
                        alt={`${hub.dossier.name} — ${hub.dossier.region}`}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    )}
                  </Link>
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 pointer-events-none">
                    <Badge tone="ivory" className="bg-ivory/95">
                      {hub.tourCount} Excursions
                    </Badge>
                    {isActive && (
                      <Badge tone="olive" className="bg-ivory/95">
                        Active Hub
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-mediterranean">
                        {hub.dossier.region}
                      </span>
                    </div>
                    <Link
                      href={`/destinations/${hub.dossier.slug}`}
                      className="mt-1.5 block"
                    >
                      <h3 className="font-serif text-2xl font-medium text-charcoal group-hover:text-terracotta transition-colors">
                        {hub.dossier.name}
                      </h3>
                    </Link>
                    <p className="mt-2 line-clamp-3 text-sm text-slate leading-relaxed">
                      {hub.dossier.description}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3 border-t border-sand pt-4">
                    <div className="flex items-center justify-between text-xs text-slate">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <MapPin className="h-3.5 w-3.5 text-terracotta" />
                        {hub.dossier.pickupZones.length} pickup zones
                      </span>
                      <span>
                        {hub.lowestStartingPriceEur
                          ? `From €${hub.lowestStartingPriceEur}`
                          : "Tailored quote"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/destinations/${hub.dossier.slug}`}
                        className={buttonVariants({
                          variant: "primary",
                          size: "sm",
                          className: "flex-1",
                        })}
                      >
                        Explore Hub
                      </Link>
                      <SetActiveHubButton
                        citySlug={hub.dossier.slug}
                        cityName={hub.dossier.name}
                        variant="outline"
                        size="sm"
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
