import Image from "next/image";
import { ArrowRight, Tag } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import type { ActiveLocale } from "@/config/locales";
import { getDepartureHubMeta } from "@/config/navigation";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getPackagesCopy } from "@/lib/i18n/packages";
import type { ExcursionPackage, PackageQuote } from "@/lib/packages";
import type { DepartureHubSlug } from "@/types/domain";
import { pickLocalized } from "@/lib/i18n/catalog";

export interface PackageCardProps {
  pkg: ExcursionPackage;
  locale: ActiveLocale;
  quote: PackageQuote;
  cities: DepartureHubSlug[];
  days: number;
  season: string | null;
  titles: string[];
  photo: { src: string; alt: string };
}

/** A package at a glance: what is in it, where from, and what it saves. */
export function PackageCard({ pkg, locale, quote, cities, days, season, titles, photo }: PackageCardProps) {
  const copy = getPackagesCopy(locale);
  const town = (slug: DepartureHubSlug) => getDepartureHubMeta(slug, locale)?.name ?? slug;
  return (
    <article
      data-testid={`package-card-${pkg.slug}`}
      className="relative flex min-w-0 flex-col overflow-hidden rounded-[1.5rem] bg-linen"
    >
      <div className="relative aspect-[16/10] bg-ink/10">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
          className="object-cover"
        />
        <span
          data-testid={`package-offer-${pkg.slug}`}
          className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-terracotta py-1 pl-2.5 pr-1 text-[13px] font-bold text-petrol-deep shadow-[0_8px_20px_-10px_rgba(4,42,48,0.7)]"
        >
          <Tag className="h-3.5 w-3.5" aria-hidden="true" />
          {copy.offerBadge}
          <span className="rounded-full bg-paper px-2 py-0.5 tabular-nums text-petrol">−{quote.savingPercent}%</span>
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-extrabold leading-tight tracking-[-0.03em]">
          {pickLocalized(pkg.title, locale)}
        </h3>
        <p data-testid={`package-count-${pkg.slug}`} className="mt-1 text-[14px] font-semibold text-ink">
          {copy.countLine(titles.length)}
        </p>
        <ol className="mt-3 space-y-1 text-[15px] leading-snug" aria-label={copy.included}>
          {titles.map((title, i) => (
            <li key={title} className="flex gap-2">
              <span aria-hidden="true" className="w-4 shrink-0 text-right font-bold tabular-nums text-accent">
                {i + 1}
              </span>
              {title}
            </li>
          ))}
        </ol>
        {season && (
          <p data-testid={`package-season-${pkg.slug}`} className="mt-3 text-[13px] font-semibold text-accent">
            {copy.season}: {season}
          </p>
        )}
        <div className="mt-auto pt-4">
          <div data-testid={`package-price-${pkg.slug}`} className="border-t border-ink/15 pt-3">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[1.75rem] font-extrabold leading-none tabular-nums tracking-[-0.04em] text-accent">
                {formatPriceEur(quote.price, locale)}
              </span>
              <s className="text-[15px] font-semibold tabular-nums text-slate decoration-terracotta decoration-2">
                <span className="sr-only">{copy.wasPrice} </span>
                {formatPriceEur(quote.combined, locale)}
              </s>
              <span className="text-[14px] font-semibold">{copy.perPerson}</span>
            </p>
            <p data-testid={`package-all-included-${pkg.slug}`} className="mt-1 text-[14px] font-bold uppercase tracking-[0.04em] text-petrol">
              {copy.allIncluded(titles.length)}
            </p>
            <p className="mt-1 text-[13px] font-semibold tabular-nums text-ink">
              {copy.separatelyLine(formatPriceEur(quote.combined, locale), formatPriceEur(quote.saving, locale))}
            </p>
          </div>
          <dl className="mt-3 space-y-1 text-[13px] leading-snug">
            <div data-testid={`package-minimum-${pkg.slug}`}>
              <dt className="sr-only">{copy.minimumLabel}</dt>
              <dd>
                {pkg.minGuests ? (
                  <>
                    <span className="font-bold text-ink">{copy.minimum(pkg.minGuests.value)}</span>
                    {pkg.minGuests.status === "proposed" && (
                      <span className="block text-slate">{copy.minimumProposed}</span>
                    )}
                  </>
                ) : (
                  <span className="font-bold text-ink">{copy.minimumUnset}</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="sr-only">{copy.stayLabel}</dt>
              <dd className="text-slate">{copy.stay(days)}</dd>
            </div>
            <div>
              <dt className="sr-only">{copy.cities}</dt>
              <dd className="text-slate">
                {copy.departing(town(quote.city))}
                {cities.length > 1 && ` · ${copy.alsoFrom(cities.filter((c) => c !== quote.city).map(town).join(", "))}`}
              </dd>
            </div>
          </dl>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <LocaleLink
              href={`/packages/${pkg.slug}`}
              data-testid={`package-view-${pkg.slug}`}
              className={buttonVariants({ variant: "outline", size: "md", className: "w-full" })}
            >
              {copy.view}
            </LocaleLink>
            <LocaleLink
              href={`/build-your-trip?package=${pkg.slug}&city=${quote.city}`}
              data-testid={`package-book-${pkg.slug}`}
              className={buttonVariants({ size: "md", className: "w-full" })}
            >
              {copy.book} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LocaleLink>
          </div>
        </div>
      </div>
    </article>
  );
}
