"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { projectToMap, TUNISIA_OUTLINE } from "@/lib/geo/tunisiaShape";
import { formatToursCount } from "@/lib/i18n/formatting";
import { getSiteCopy } from "@/lib/i18n/site";
import { cn } from "@/lib/utils";
import type { DepartureHubSlug } from "@/types/domain";

export interface TownOnMap {
  slug: DepartureHubSlug;
  name: string;
  description: string;
  coordinates: [number, number];
  tourCount: number;
  isPrimary: boolean;
  image: { src: string; alt: string };
}

/** Window onto the map: the coast, with open sea on the right for the labels. */
const VIEW = { x: 85, y: 22, width: 555, height: 440 };
const LABEL_X = 455;
const LABEL_TOP = 61;
const LABEL_STEP = 56;

export function TunisiaDiscoveryMap({ towns }: { towns: TownOnMap[] }) {
  const { locale } = useLocale();
  const copy = getSiteCopy(locale).map;
  const { preferredDepartureCity, setPreferredDepartureCity } =
    useTravelPreferences();
  const [hovered, setHovered] = useState<DepartureHubSlug | null>(null);

  // Labels run down the sea in the same north-to-south order as the coast.
  const ordered = [...towns].sort(
    (a, b) => b.coordinates[0] - a.coordinates[0],
  );
  const activeSlug = hovered ?? preferredDepartureCity;
  const active = towns.find((t) => t.slug === activeSlug) ?? towns[0];

  return (
    <section className="px-2 sm:px-4">
      <div className="overflow-hidden rounded-[1.75rem] bg-aqua text-petrol-deep sm:rounded-[2.25rem]">
        <div className="page-shell grid gap-8 pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-x-14 lg:pt-20">
          <div className="order-1 lg:self-end">
            <h2 className="type-display-section">
              <SplitTitle parts={copy.title} />
            </h2>
            <p className="mt-5 max-w-md text-lg font-medium leading-relaxed">
              {copy.body}
            </p>
          </div>

          <div className="relative order-3 -mx-5 lg:order-2 lg:row-span-2 lg:mx-0 lg:-mr-6 lg:self-end">
            <div
              data-testid="tunisia-discovery-map"
              role="group"
              aria-label={copy.label}
              className="relative"
              style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}` }}
              onMouseLeave={() => setHovered(null)}
            >
              <svg
                aria-hidden="true"
                viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
                className="absolute inset-0 h-full w-full"
              >
                <path d={TUNISIA_OUTLINE} className="fill-ivory" />
                {ordered.map((town, i) => {
                  const p = projectToMap(town.coordinates);
                  const isActive = town.slug === active.slug;
                  const y = LABEL_TOP + i * LABEL_STEP;
                  return (
                    <g
                      key={town.slug}
                      className={cn(
                        "transition-colors",
                        isActive ? "text-petrol-deep" : "text-petrol-deep/45",
                      )}
                    >
                      <path
                        d={`M${p.x} ${p.y}L${LABEL_X - 34} ${y}H${LABEL_X - 8}`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={isActive ? 2 : 1}
                      />
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={isActive ? 7.5 : 4}
                        className={cn(
                          "stroke-petrol-deep",
                          isActive ? "fill-terracotta" : "fill-ivory",
                        )}
                        strokeWidth={2}
                      />
                    </g>
                  );
                })}
              </svg>
              {ordered.map((town, i) => {
                const isActive = town.slug === active.slug;
                return (
                  <button
                    key={town.slug}
                    type="button"
                    data-testid={`map-marker-${town.slug}`}
                    aria-pressed={town.slug === preferredDepartureCity}
                    onMouseEnter={() => setHovered(town.slug)}
                    onFocus={() => setHovered(town.slug)}
                    onBlur={() => setHovered(null)}
                    onClick={() => setPreferredDepartureCity(town.slug)}
                    className={cn(
                      "absolute flex min-h-8 -translate-y-1/2 lg:min-h-11 cursor-pointer items-center whitespace-nowrap text-left text-[clamp(0.95rem,2.1vw,1.75rem)] font-extrabold leading-none tracking-[-0.04em] transition-colors",
                      isActive ? "text-petrol-deep" : "text-petrol-deep/75",
                    )}
                    style={{
                      left: `${((LABEL_X - VIEW.x) / VIEW.width) * 100}%`,
                      top: `${((LABEL_TOP + i * LABEL_STEP - VIEW.y) / VIEW.height) * 100}%`,
                    }}
                  >
                    {town.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            data-testid="tunisia-map-detail-card"
            aria-live="polite"
            className="order-2 grid grid-cols-[7.5rem_1fr] lg:order-3 lg:pb-20 gap-5 self-start sm:grid-cols-[12rem_1fr] sm:gap-7"
          >
            <div className="arch relative aspect-[3/4] w-full bg-petrol">
              <Image
                key={active.slug}
                src={active.image.src}
                alt={active.image.alt}
                fill
                sizes="192px"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col items-start self-end">
              <h3 className="text-[clamp(1.6rem,3vw,2.4rem)] leading-none">
                {active.name}
              </h3>
              <p className="mt-1.5 text-[15px] font-bold">
                {formatToursCount(active.tourCount, locale)} {copy.count}
                {active.isPrimary && `. ${copy.main}`}
              </p>
              <p className="mt-2 text-[15px] leading-relaxed">
                {active.description}
              </p>
              <LocaleLink
                href={`/destinations/${active.slug}`}
                className={buttonVariants({
                  variant: "petrol",
                  className: "mt-4",
                })}
              >
                {copy.explore} {active.name}
                <ArrowRight className="h-4 w-4" />
              </LocaleLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
