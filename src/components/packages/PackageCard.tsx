import Image from "next/image";
import { ArrowRight } from "lucide-react";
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
      className="flex min-w-0 flex-col overflow-hidden rounded-[1.5rem] bg-linen"
    >
      <div className="relative aspect-[16/10] bg-ink/10">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
          className="object-cover"
        />
        <span className="absolute left-3 top-3 rounded-full bg-paper px-2.5 py-1 text-[13px] font-bold tabular-nums text-petrol">
          −{quote.savingPercent}%
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-extrabold leading-tight tracking-[-0.03em]">
          {pickLocalized(pkg.title, locale)}
        </h3>
        <p className="mt-1 text-[13px] text-slate">
          {copy.excursions(titles.length)} · {copy.days(days)}
        </p>
        <ul className="mt-3 space-y-1 text-[15px] leading-snug" aria-label={copy.included}>
          {titles.map((title) => (
            <li key={title} className="flex gap-2">
              <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              {title}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] text-slate">
          {copy.cities}: {cities.map(town).join(", ")}
        </p>
        {season && (
          <p data-testid={`package-season-${pkg.slug}`} className="mt-1 text-[13px] font-semibold text-accent">
            {copy.season}: {season}
          </p>
        )}
        <div className="mt-auto pt-4">
          <dl
            data-testid={`package-price-${pkg.slug}`}
            className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-0.5 border-t border-ink/15 pt-3 text-[14px]"
          >
            <dt className="text-slate">{copy.separately}</dt>
            <dd className="text-right tabular-nums">{formatPriceEur(quote.combined, locale)}</dd>
            <dt className="text-slate">{copy.save}</dt>
            <dd className="text-right font-bold tabular-nums text-olive">
              {formatPriceEur(quote.saving, locale)} ({quote.savingPercent}%)
            </dd>
            <dt className="font-bold">{copy.packagePrice}</dt>
            <dd className="text-right">
              <span className="text-2xl font-extrabold tabular-nums tracking-[-0.04em]">
                {formatPriceEur(quote.price, locale)}
              </span>{" "}
              <span className="text-[13px] text-slate">{copy.perPerson}</span>
            </dd>
          </dl>
          <p className="mt-1 text-[12px] text-slate">{copy.priceFrom(town(quote.city))}</p>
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
