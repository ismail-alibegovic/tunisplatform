import Image from "next/image";
import { ArrowRight, Tag } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import type { ActiveLocale } from "@/config/locales";
import { getDepartureHubMeta } from "@/config/navigation";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getDepartureRuleCopy } from "@/lib/departureRule";
import { getPackagesCopy } from "@/lib/i18n/packages";
import type { ExcursionPackage, PackageQuote } from "@/lib/packages";
import type { DepartureHubSlug } from "@/types/domain";
import { pickLocalized } from "@/lib/i18n/catalog";
import { cn } from "@/lib/utils";

export interface PackageCardProps {
  pkg: ExcursionPackage;
  locale: ActiveLocale;
  quote: PackageQuote;
  cities: DepartureHubSlug[];
  season: string | null;
  titles: string[];
  photo: { src: string; alt: string };
  /** The town the guest picked: the link keeps it, and the card need not list the others. */
  from?: DepartureHubSlug;
  /** On phones: the photo beside the text, for a list that scrolls down. */
  compact?: boolean;
}

/** A package at a glance: what is in it, where from, and what it saves. */
export function PackageCard({ pkg, locale, quote, cities, season, titles, photo, from, compact }: PackageCardProps) {
  const copy = getPackagesCopy(locale);
  const town = (slug: DepartureHubSlug) => getDepartureHubMeta(slug, locale)?.name ?? slug;
  return (
    <article
      data-testid={`package-card-${pkg.slug}`}
      className={cn(
        "group relative flex w-full min-w-0 flex-col overflow-hidden rounded-[1.25rem] bg-linen",
        compact && "max-sm:grid max-sm:grid-cols-[6.5rem_minmax(0,1fr)]",
      )}
    >
      <div className={cn("relative shrink-0 bg-ink/10", compact ? "sm:aspect-[2/1]" : "aspect-[2/1]")}>
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.03]"
        />
        <span
          data-testid={`package-offer-${pkg.slug}`}
          className="absolute left-2 top-2 inline-flex sm:left-3 sm:top-3 items-center gap-1.5 rounded-full bg-terracotta py-1 pl-2.5 pr-1 text-[13px] font-bold text-petrol-deep shadow-[0_8px_20px_-10px_rgba(4,42,48,0.7)]"
        >
          <Tag className="h-3.5 w-3.5" aria-hidden="true" />
          <span className={cn(compact && "max-sm:sr-only")}>{copy.offerBadge}</span>
          <span className="rounded-full bg-paper px-2 py-0.5 tabular-nums text-petrol">−{quote.savingPercent}%</span>
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-5">
        <h3 className="text-lg sm:text-xl font-extrabold leading-tight tracking-[-0.03em]">
          {pickLocalized(pkg.title, locale)}
        </h3>
        <p data-testid={`package-count-${pkg.slug}`} className={cn("mt-0.5 text-[13px] font-semibold text-slate", compact && "max-sm:hidden")}>
          {copy.countLine(titles.length)}
        </p>
        <ol className={cn("space-y-1 text-[14px] leading-snug sm:mt-2.5 sm:text-[15px]", compact ? "mt-1.5 max-sm:space-y-0.5 max-sm:text-[13px]" : "mt-2.5")} aria-label={copy.included}>
          {titles.map((title, i) => (
            <li key={title} className="flex gap-2">
              <span aria-hidden="true" className="w-4 shrink-0 text-right font-bold tabular-nums text-accent">
                {i + 1}
              </span>
              <span className={cn("min-w-0", compact && "max-sm:truncate")} title={title}>{title}</span>
            </li>
          ))}
        </ol>
        {season && (
          <p data-testid={`package-season-${pkg.slug}`} className="mt-2 text-[13px] font-semibold text-accent">
            {copy.season}: {season}
          </p>
        )}
        <div className={cn("mt-auto", compact ? "pt-2 sm:pt-3" : "pt-3")}>
          <div data-testid={`package-price-${pkg.slug}`} className={cn("border-t border-ink/15", compact ? "pt-2 sm:pt-3" : "pt-3")}>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span data-testid={`package-amount-${pkg.slug}`} className="text-[1.75rem] font-extrabold leading-none tabular-nums tracking-[-0.04em] text-accent">
                {formatPriceEur(quote.price, locale)}
              </span>
              <s className="text-[15px] font-semibold tabular-nums text-slate decoration-terracotta decoration-2">
                <span className="sr-only">{copy.wasPrice} </span>
                {formatPriceEur(quote.combined, locale)}
              </s>
              <span className="text-[14px] font-semibold">{copy.perPerson}</span>
            </p>
            <p data-testid={`package-all-included-${pkg.slug}`} className="mt-1 text-[14px] font-bold text-petrol">
              {copy.allIncluded(titles.length)}
            </p>
            <p className={cn("mt-1 text-[13px] font-semibold tabular-nums text-ink", compact && "max-sm:hidden")}>
              {copy.separatelyLine(formatPriceEur(quote.combined, locale), formatPriceEur(quote.saving, locale))}
            </p>
          </div>
          <p data-testid={`package-minimum-${pkg.slug}`} className={cn("mt-1 text-[13px] text-slate", compact && "max-sm:mt-0.5")}>
            {getDepartureRuleCopy(locale).short}
          </p>
          {!from && (
            <p className={cn("mt-2 text-[13px] leading-snug text-slate", compact && "max-sm:hidden")}>
              {copy.departing(town(quote.city))}
              {cities.length > 1 && ` · ${copy.alsoFrom(cities.filter((c) => c !== quote.city).map(town).join(", "))}`}
            </p>
          )}
          {/* The one link covers the whole card. */}
          <LocaleLink
            href={`/packages/${pkg.slug}${from ? `?city=${from}` : ""}`}
            data-testid={`package-view-${pkg.slug}`}
            className={buttonVariants({ className: cn("mt-3 w-full after:absolute after:inset-0", compact && "max-sm:mt-2.5 max-sm:h-10") })}
          >
            {copy.view}
            <span className="sr-only">: {pickLocalized(pkg.title, locale)}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LocaleLink>
        </div>
      </div>
    </article>
  );
}
