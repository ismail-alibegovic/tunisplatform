"use client";

import { useState } from "react";
import { ArrowRight, Tag } from "lucide-react";
import { PackageCard, type PackageCardProps } from "@/components/packages/PackageCard";
import { PackageTowns } from "@/components/packages/PackageTowns";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { Shelf } from "@/components/ui/Shelf";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { pickLocalized } from "@/lib/i18n/catalog";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getPackagesCopy } from "@/lib/i18n/packages";
import { homePackageOrder, type PackageQuote } from "@/lib/packages";
import { useToday } from "@/lib/useToday";
import { DEPARTURE_HUB_SLUGS, type DepartureHubSlug } from "@/types/domain";

type HomePackage = Omit<PackageCardProps, "locale" | "quote" | "from"> & { quotes: PackageQuote[] };
const FEATURED = 3;

/** The main offer: the packages from the guest's own town, the first three in full. */
export function HomePackages({ packages, initialMonth }: { packages: HomePackage[]; initialMonth: number }) {
  const { locale } = useLocale();
  const copy = getPackagesCopy(locale);
  const { preferredDepartureCity } = useTravelPreferences();
  const today = useToday();
  const [chosen, setChosen] = useState<DepartureHubSlug | null>(null);
  const town = chosen ?? preferredDepartureCity;

  const here = packages.flatMap(({ quotes, ...item }) => {
    const quote = quotes.find(({ city }) => city === town);
    return quote ? [{ ...item, quote }] : [];
  });
  const month = today ? Number(today.slice(5, 7)) : initialMonth;
  const shown = homePackageOrder(here.map(({ pkg }) => pkg.slug), month).map(
    (slug) => here.find(({ pkg }) => pkg.slug === slug)!,
  );
  const more = shown.slice(FEATURED);

  return (
    <section id="packages" data-testid="home-packages" className="scroll-mt-20 px-2 pt-6 sm:px-4 sm:pt-10">
      <div className="on-dark rounded-[1.75rem] bg-petrol-deep py-6 text-ivory sm:rounded-[2.25rem] sm:py-10">
        <div className="page-shell max-sm:px-5">
          <p
            data-testid="home-packages-eyebrow"
            className="mb-3 inline-flex items-center gap-2 rounded-full bg-terracotta px-3 py-1 text-[13px] font-bold text-petrol-deep"
          >
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            {copy.homeEyebrow}
          </p>
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2">
            <h2 className="type-display-section">{copy.homeTitle}</h2>
            <p className="max-w-md font-medium leading-snug">{copy.homeBody}</p>
          </div>
          <div className="mt-5">
            <PackageTowns towns={[...DEPARTURE_HUB_SLUGS]} value={town} onChange={setChosen} tone="dark" />
          </div>
        </div>

        <Shelf key={town} count={Math.min(shown.length, FEATURED)} className="page-shell relative mt-5 flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto pb-1 text-ink [scrollbar-width:none] max-sm:px-5 max-sm:scroll-px-5 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible lg:grid-cols-3">
          {shown.slice(0, FEATURED).map((item) => (
            <li key={item.pkg.slug} className="flex w-[82%] shrink-0 snap-start sm:w-auto">
              <PackageCard {...item} from={town} locale={locale} />
            </li>
          ))}
        </Shelf>

        <div className="page-shell mt-4 max-sm:px-5 sm:mt-5">
          {more.length > 0 && (
          <>
          <h3 className="text-lg">{copy.morePackages}</h3>
          <ul className="mt-2 grid border-t border-ivory/20 sm:grid-cols-2 sm:gap-x-10">
            {more.map(({ pkg, quote, titles }) => (
              <li key={pkg.slug} className="border-b border-ivory/20">
                <LocaleLink
                  href={`/packages/${pkg.slug}?city=${town}`}
                  className="group flex min-h-14 items-center gap-4 py-2.5"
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
          </>
          )}
          <LocaleLink
            href="/packages"
            data-testid="home-packages-all"
            className="mt-3 inline-flex min-h-11 items-center gap-2 font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
          >
            {copy.homeCta} <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </LocaleLink>
        </div>
      </div>
    </section>
  );
}
