"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Columns3, Plus, X } from "lucide-react";
import {
  formatActiveDuration,
  formatOperatingMonths,
  formatSeasonList,
  getEffectiveSeasonsAndMonths,
} from "@/components/tour-detail/tourDetailFormat";
import { buttonVariants } from "@/components/ui/Button";
import { DayLine } from "@/components/ui/DayLine";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatClock } from "@/lib/dayline";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill } from "@/lib/i18n/pages";
import { getSiteCopy } from "@/lib/i18n/site";
import {
  getChildUnitPrice,
  getEffectiveChildMaxAge,
  getStartingPriceForTour,
} from "@/lib/pricing";
import { MAX_COMPARE_TOURS } from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { DepartureHubSlug, Tour, TourType } from "@/types/domain";

const compareHref = (locale: string, slugs: string[]) =>
  `/${locale}/compare${slugs.length ? `?tours=${slugs.join(",")}` : ""}`;

/** The one departure each column describes: the chosen town, or the nearest offer. */
function getColumn(tour: Tour, city: DepartureHubSlug) {
  const options = tour.departureOptions.filter((o) => o.isAvailable);
  const option =
    options.find((o) => o.citySlug === city) ??
    options.find((o) => o.citySlug === tour.primaryDepartureCity) ??
    options[0];
  const priceOf = (type: TourType) => {
    const variants = option.variants.filter((v) => v.tourType === type);
    const amounts = variants.flatMap(({ priceRule }) =>
      priceRule.basis === "per-person" && priceRule.adultPrice
        ? [priceRule.adultPrice]
        : [],
    );
    return {
      offered: variants.length > 0,
      amount: amounts.length ? Math.min(...amounts) : null,
    };
  };
  return {
    tour,
    option,
    standard: priceOf("group"),
    vip: priceOf("private"),
    childMaxAge: getEffectiveChildMaxAge(option.variants[0]?.priceRule),
  };
}

type Column = ReturnType<typeof getColumn>;

export function CompareView({ tours }: { tours: Tour[] }) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const copy = getDiscoverCopy(locale).compare;
  const { demo } = getSiteCopy(locale);
  const {
    compareTourSlugs,
    setCompareTours,
    preferredDepartureCity: city,
    setPreferredDepartureCity,
    isHydrated,
  } = useTravelPreferences();

  const shown = tours.map((tour) => tour.slug).join(",");
  const stored = compareTourSlugs.join(",");

  // Opened without a list: show what this visitor has shortlisted. Opened from
  // a link: that list becomes the shortlist, once, so removing still works.
  const synced = useRef("");
  useEffect(() => {
    if (!isHydrated) return;
    if (!shown) {
      if (stored) router.replace(compareHref(locale, stored.split(",")));
    } else if (synced.current !== shown) {
      synced.current = shown;
      if (shown !== stored) setCompareTours(shown.split(","));
    }
  }, [isHydrated, shown, stored, locale, router, setCompareTours]);

  if (tours.length === 0) {
    return (
      <div className="page-shell pb-20 sm:pb-28">
        <EmptyState
          title={copy.emptyTitle}
          description={copy.emptyBody}
          icon={<Columns3 className="h-5 w-5" strokeWidth={1.5} />}
          actionLabel={copy.emptyCta}
          actionHref="/tours"
        />
      </div>
    );
  }

  const columns = tours.map((tour) => getColumn(tour, city));
  const hubs = getLocalizedDepartureHubs(locale);
  const hubName = (slug: DepartureHubSlug) =>
    hubs.find((hub) => hub.slug === slug)?.name ?? slug;
  const remove = (slug: string) => {
    const next = tours.map((t) => t.slug).filter((s) => s !== slug);
    setCompareTours(next);
    router.replace(compareHref(locale, next), { scroll: false });
  };

  const price = (amount: number | null) =>
    amount === null
      ? messages.terminology.priceOnRequest
      : formatPriceEur(amount, locale);
  const tier = (offered: boolean, amount: number | null) =>
    offered ? price(amount) : copy.notOffered;
  const unconfirmed = (tour: Tour) =>
    tour.confirmationStatus === "sample-unconfirmed";
  const pending = (
    <span className="mb-1 block text-[13px] font-semibold text-accent">
      {copy.pending}
    </span>
  );

  const list = (items: string[], icon?: ReactNode) =>
    items.length === 0 ? (
      copy.none
    ) : (
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={`${item}-${i}`} className="flex gap-2">
            {icon}
            <span className="min-w-0">{item}</span>
          </li>
        ))}
      </ul>
    );

  /** "short" values sit side by side on a phone, "long" ones are stacked. */
  const rows: {
    key: keyof typeof copy.rows;
    label: string;
    long?: boolean;
    value: (column: Column) => ReactNode;
  }[] = [
    {
      key: "adult",
      label: copy.rows.adult,
      value: ({ tour, option }) => (
        <span className="text-xl font-extrabold tracking-[-0.03em] sm:text-2xl">
          {price(getStartingPriceForTour(tour, option.citySlug, locale).amount)}
        </span>
      ),
    },
    {
      key: "child",
      label: fill(copy.rows.child, { age: columns[0].childMaxAge }),
      value: ({ tour, option }) =>
        price(
          getChildUnitPrice(
            getStartingPriceForTour(tour, option.citySlug, locale).amount,
          ),
        ),
    },
    {
      key: "tiers",
      label: copy.rows.tiers,
      value: ({ standard, vip }) => (
        <>
          <span className="block">
            {copy.standard}: {tier(standard.offered, standard.amount)}
          </span>
          <span className="block">
            {copy.vip}: {tier(vip.offered, vip.amount)}
          </span>
        </>
      ),
    },
    {
      key: "duration",
      label: copy.rows.duration,
      value: ({ tour, option }) => formatActiveDuration(tour, option, locale),
    },
    {
      key: "departure",
      label: copy.rows.departure,
      value: ({ option }) =>
        option.citySlug === city ? (
          option.cityName
        ) : (
          <span className="font-semibold text-accent">
            {fill(copy.notFrom, {
              city: hubName(city),
              other: option.cityName,
            })}
          </span>
        ),
    },
    {
      key: "back",
      label: copy.rows.back,
      value: ({ tour, option }) => (
        <>
          <span className="text-lg font-extrabold tabular-nums">
            {formatClock(option.schedule.returnTime)}
          </span>
          <DayLine
            className="mt-1.5"
            departure={option.schedule.departureTime}
            back={option.schedule.returnTime}
            days={tour.durationDays}
            locale={locale}
          />
        </>
      ),
    },
    {
      key: "season",
      label: copy.rows.season,
      value: ({ tour, option }) => {
        const when = getEffectiveSeasonsAndMonths(tour, option);
        if (when.isYearRound) return copy.allYear;
        return (
          formatOperatingMonths(when.operatingMonths, locale) ??
          formatSeasonList(when.availableSeasons, { locale })
        );
      },
    },
    {
      key: "places",
      label: copy.rows.places,
      long: true,
      value: ({ tour }) =>
        list(
          tour.checkpoints
            .filter((cp) => cp.type === "attraction" || cp.type === "overnight")
            .map((cp) => cp.title),
        ),
    },
    {
      key: "included",
      label: copy.rows.included,
      long: true,
      value: ({ tour }) => (
        <>
          {unconfirmed(tour) && pending}
          {list(
            tour.included,
            <Check
              className="mt-1 h-4 w-4 shrink-0 text-olive"
              strokeWidth={2.5}
              aria-hidden="true"
            />,
          )}
        </>
      ),
    },
    {
      key: "practical",
      label: copy.rows.practical,
      long: true,
      value: ({ tour }) => list(tour.goodToKnow),
    },
  ];

  const grid = cn(
    "grid gap-x-3 sm:gap-x-6",
    columns.length === 1 && "grid-cols-1",
    columns.length === 2 && "grid-cols-2",
    columns.length === 3 && "grid-cols-3",
  );
  const stacked = cn(
    "grid grid-cols-1 gap-x-6 gap-y-4",
    columns.length === 2 && "md:grid-cols-2",
    columns.length === 3 && "md:grid-cols-3",
  );

  return (
    <div className="page-shell pb-20 sm:pb-28" data-testid="compare-view">
      <label className="block max-w-xs text-sm font-medium text-slate">
        {copy.city}
        <select
          data-testid="compare-city"
          value={city}
          onChange={(e) =>
            setPreferredDepartureCity(e.target.value as DepartureHubSlug)
          }
          className="mt-1 h-12 w-full cursor-pointer rounded-xl border border-sand bg-[#fffcf7] px-3 text-base font-semibold text-ink hover:border-petrol"
        >
          {hubs.map((hub) => (
            <option key={hub.slug} value={hub.slug}>
              {hub.name}
            </option>
          ))}
        </select>
      </label>

      <ul className={cn(grid, "mt-8")}>
        {columns.map(({ tour }) => {
          const cover = tour.images.find((i) => i.isPrimary) ?? tour.images[0];
          return (
            <li
              key={tour.slug}
              data-testid={`compare-column-${tour.slug}`}
              className="flex min-w-0 flex-col"
            >
              <div className="arch relative aspect-[4/5] bg-linen sm:aspect-square lg:aspect-[4/3] lg:rounded-[1.5rem]">
                <Image
                  src={cover.src}
                  alt=""
                  fill
                  sizes="(max-width: 1023px) 45vw, 26rem"
                  className="object-cover"
                />
              </div>
              <h2 className="mt-3 text-[0.95rem] leading-tight [overflow-wrap:anywhere] sm:text-2xl">
                <LocaleLink
                  href={`/tours/${tour.slug}`}
                  className="hover:text-accent"
                >
                  {tour.title}
                </LocaleLink>
              </h2>
              <button
                type="button"
                data-testid={`compare-remove-${tour.slug}`}
                aria-label={fill(copy.removeLabel, { title: tour.title })}
                onClick={() => remove(tour.slug)}
                className="mt-auto inline-flex min-h-11 cursor-pointer items-center gap-1.5 self-start text-sm font-bold text-slate hover:text-accent"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                {messages.common.remove}
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-sm text-slate">{demo.terms}</p>

      {rows.map((row) => (
        <section
          key={row.key}
          data-testid={`compare-row-${row.key}`}
          className="mt-5 border-t-2 border-ink/80 pt-3"
        >
          <h3 className="text-sm font-bold text-slate">{row.label}</h3>
          <ul className={cn(row.long ? stacked : grid, "mt-2")}>
            {columns.map((column) => (
              <li
                key={column.tour.slug}
                className="min-w-0 break-words text-[15px] font-medium leading-snug"
              >
                <span
                  className={cn(
                    "mb-1 block font-extrabold",
                    row.long ? "md:sr-only" : "sr-only",
                  )}
                >
                  {column.tour.title}
                </span>
                {row.value(column)}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <ul className={cn(stacked, "mt-9")}>
        {columns.map(({ tour, option }) => (
          <li key={tour.slug}>
            <LocaleLink
              href={`/tours/${tour.slug}?city=${option.citySlug}`}
              className={buttonVariants({
                className: "h-full w-full min-w-0 justify-between whitespace-normal text-left",
              })}
            >
              <span>
                {copy.view}
                <span className="block text-sm font-medium">{tour.title}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </LocaleLink>
          </li>
        ))}
      </ul>

      {columns.length < MAX_COMPARE_TOURS && (
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2">
          <LocaleLink
            href="/tours"
            className={buttonVariants({ variant: "outline" })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {copy.addMore}
          </LocaleLink>
          {columns.length === 1 && <p className="text-slate">{copy.onlyOne}</p>}
        </div>
      )}
    </div>
  );
}
