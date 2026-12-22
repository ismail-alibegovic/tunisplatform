"use client";

import { useState } from "react";
import { ArrowRight, Tag } from "lucide-react";
import { PackageCard, type PackageCardProps } from "@/components/packages/PackageCard";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { pickLocalized } from "@/lib/i18n/catalog";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getPackagesCopy } from "@/lib/i18n/packages";
import { homePackageOrder } from "@/lib/packages";
import { useToday } from "@/lib/useToday";
import { cn } from "@/lib/utils";

type HomePackage = Omit<PackageCardProps, "locale">;
type Region = "coast" | "djerba";
const REGIONS: Region[] = ["coast", "djerba"];
const FEATURED = 3;

/** The main offer: every package from where the guest stays, the first three in full. */
export function HomePackages({ packages, initialMonth }: { packages: HomePackage[]; initialMonth: number }) {
  const { locale } = useLocale();
  const copy = getPackagesCopy(locale);
  const { preferredDepartureCity } = useTravelPreferences();
  const today = useToday();
  const [chosen, setChosen] = useState<Region | null>(null);
  const region = chosen ?? (preferredDepartureCity === "djerba" ? "djerba" : "coast");

  const here = packages.filter(({ cities }) => cities.includes("djerba") === (region === "djerba"));
  const month = today ? Number(today.slice(5, 7)) : initialMonth;
  const shown = homePackageOrder(here.map(({ pkg }) => pkg.slug), month).map(
    (slug) => here.find(({ pkg }) => pkg.slug === slug)!,
  );

  return (
    <section id="packages" data-testid="home-packages" className="scroll-mt-20 px-2 pt-10 sm:px-4 sm:pt-16">
      <div className="on-dark rounded-[1.75rem] bg-petrol-deep py-8 text-ivory sm:rounded-[2.25rem] sm:py-14">
        <div className="page-shell flex flex-wrap items-end justify-between gap-x-10 gap-y-5 max-sm:px-5">
          <div>
            <p
              data-testid="home-packages-eyebrow"
              className="mb-4 inline-flex items-center gap-2 rounded-full bg-terracotta px-3.5 py-1.5 text-[14px] font-bold text-petrol-deep"
            >
              <Tag className="h-4 w-4" aria-hidden="true" />
              {copy.homeEyebrow}
            </p>
            <h2 className="type-display-section">{copy.homeTitle}</h2>
            <p className="mt-3 max-w-lg text-lg font-medium leading-relaxed">{copy.homeBody}</p>
          </div>
          <div role="group" aria-label={copy.regionLabel} className="flex rounded-full bg-ivory/12 p-1">
            {REGIONS.map((key) => (
              <button
                key={key}
                type="button"
                data-testid={`home-packages-${key}`}
                aria-pressed={region === key}
                onClick={() => setChosen(key)}
                className={cn(
                  "min-h-11 cursor-pointer rounded-full px-6 text-[15px] font-bold transition-colors",
                  region === key ? "bg-ivory text-petrol-deep" : "hover:bg-ivory/15",
                )}
              >
                {copy.regions[key]}
              </button>
            ))}
          </div>
        </div>

        <ul className="page-shell mt-7 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 text-ink max-sm:px-5 max-sm:scroll-px-5 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3">
          {shown.slice(0, FEATURED).map((item) => (
            <li key={item.pkg.slug} className="flex w-[85%] shrink-0 snap-start sm:w-auto">
              <PackageCard {...item} locale={locale} />
            </li>
          ))}
        </ul>

        <div className="page-shell mt-8 max-sm:px-5">
          <h3 className="text-xl">{copy.morePackages}</h3>
          <ul className="mt-2 grid border-t border-ivory/20 sm:grid-cols-2 sm:gap-x-10">
            {shown.slice(FEATURED).map(({ pkg, quote, titles }) => (
              <li key={pkg.slug} className="border-b border-ivory/20">
                <LocaleLink
                  href={`/packages/${pkg.slug}`}
                  className="group flex min-h-16 items-center gap-4 py-3"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold leading-snug underline-offset-4 group-hover:underline">
                      {pickLocalized(pkg.title, locale)}
                    </span>
                    <span className="block text-[13px] text-ivory/80">{copy.countLine(titles.length)}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-terracotta px-2 py-0.5 text-[13px] font-bold tabular-nums text-petrol-deep">
                    −{quote.savingPercent}%
                  </span>
                  <span className="shrink-0 text-right leading-tight">
                    <span className="block text-lg font-extrabold tabular-nums">{formatPriceEur(quote.price, locale)}</span>
                    <span className="block text-[12px] text-ivory/80">{copy.perPerson}</span>
                  </span>
                </LocaleLink>
              </li>
            ))}
          </ul>
          <LocaleLink
            href="/packages"
            data-testid="home-packages-all"
            className="mt-5 inline-flex min-h-11 items-center gap-2 text-lg font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
          >
            {copy.homeCta} <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </LocaleLink>
        </div>
      </div>
    </section>
  );
}
