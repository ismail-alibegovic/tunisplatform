"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Check, Columns3, Plus } from "lucide-react";
import { CompareLayout, type CompareRow } from "@/components/compare/CompareLayout";
import {
  formatActiveDuration,
  formatOperatingMonths,
  formatSeasonList,
  getEffectiveSeasonsAndMonths,
} from "@/components/tour-detail/tourDetailFormat";
import { buttonVariants } from "@/components/ui/Button";
import { DemoNote } from "@/components/ui/DemoNote";
import { DayLine } from "@/components/ui/DayLine";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatClock, parseClock } from "@/lib/dayline";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill } from "@/lib/i18n/pages";
import { tx } from "@/lib/i18n/catalog";
import { inclusionLabel, inclusionsFor } from "@/lib/inclusions";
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
  const {
    compareTourSlugs,
    setCompareTours,
    preferredDepartureCity: city,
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

  // Facts worked out from the columns, never a recommendation.
  const adultAmount = ({ tour, option }: Column) =>
    getStartingPriceForTour(tour, option.citySlug, locale).amount;
  const minutesAway = ({ option }: Column) => {
    const { departureTime, returnTime, durationDays } = option.schedule;
    return (
      (durationDays - 1) * 1440 +
      (parseClock(returnTime) ?? 0) -
      (parseClock(departureTime) ?? 0)
    );
  };
  const only = (value: (column: Column) => number | null, pick: typeof Math.min) => {
    const values = columns.map(value);
    if (columns.length < 2 || values.some((v) => v === null)) return null;
    const best = pick(...(values as number[]));
    const hits = values.filter((v) => v === best);
    return hits.length === 1 ? columns[values.indexOf(best)].tour.slug : null;
  };
  const cheapest = only(adultAmount, Math.min);
  const earliest = only(
    ({ option }) =>
      (option.schedule.durationDays - 1) * 1440 +
      (parseClock(option.schedule.returnTime) ?? 0),
    Math.min,
  );
  const shortest = only(minutesAway, Math.min);
  const longest = only(minutesAway, Math.max);
  const marks: Record<string, [string | null, string][]> = {
    adult: [[cheapest, copy.marks.cheapest]],
    duration: [
      [shortest, copy.marks.shortest],
      [longest, copy.marks.longest],
    ],
    back: [[earliest, copy.marks.earliest]],
  };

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
    key: string;
    label: string;
    long?: boolean;
    value: (column: Column) => ReactNode;
  }[] = [
    {
      key: "adult",
      label: copy.rows.adult,
      value: ({ tour, option }) => (
        <span
          className={cn(
            "font-extrabold leading-tight tracking-[-0.04em]",
            adultAmount({ tour, option } as Column) === null
              ? "text-base sm:text-xl"
              : "text-2xl sm:text-[2rem]",
          )}
        >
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
          {(
            [
              [copy.standard, standard],
              [copy.vip, vip],
            ] as const
          ).map(([name, { offered, amount }]) => (
            <span key={name} className="block sm:flex sm:gap-2">
              <span className="block text-[13px] font-normal text-slate sm:w-20 sm:text-[15px]">
                {name}
              </span>
              <span className="tabular-nums max-sm:mb-1.5 max-sm:block">
                {tier(offered, amount)}
              </span>
            </span>
          ))}
        </>
      ),
    },
    ...(["lunch", "tickets"] as const).map((what) => ({
      key: what,
      label:
        what === "lunch"
          ? tx(locale, "Lunch", "Obiad")
          : tx(locale, "Entrance tickets", "Bilety wstępu"),
      long: true,
      value: ({ tour, standard, vip }: Column) => (
        <>
          {(
            [
              [copy.standard, "standard", Boolean(standard.offered)],
              [copy.vip, "vip", Boolean(vip.offered)],
            ] as const
          )
            .filter(([, , offered]) => offered)
            .map(([name, tier]) => (
              <span key={tier} className="block">
                <span className="text-slate">{name}: </span>
                {inclusionLabel(what, inclusionsFor(tour.slug, tier)[what], locale)}
              </span>
            ))}
        </>
      ),
    })),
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
            note={false}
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

  const rowsFor: CompareRow[] = rows.map((row) => ({
    ...row,
    value: (index: number) => row.value(columns[index]),
  }));

  return (
    <CompareLayout
      items={columns.map(({ tour, option }) => ({
        slug: tour.slug,
        title: tour.title,
        href: `/tours/${tour.slug}?city=${option.citySlug}`,
        cover: tour.images.find((i) => i.isPrimary) ?? tour.images[0],
      }))}
      rows={rowsFor}
      marks={marks}
      removeLabel={copy.removeLabel}
      viewLabel={copy.view}
      onRemove={remove}
      toolbar={
        <>
          <CityPicker />
          {columns.length < MAX_COMPARE_TOURS && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {columns.length === 1 && <p className="text-slate">{copy.onlyOne}</p>}
              <LocaleLink
                href="/tours"
                className={buttonVariants({ variant: "outline" })}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {copy.addMore}
              </LocaleLink>
            </div>
          )}
        </>
      }
      notes={<DemoNote locale={locale} className="mt-4" />}
    />
  );
}

/** The town the comparison is worked out for; both comparisons share it. */
export function CityPicker() {
  const { locale } = useLocale();
  const copy = getDiscoverCopy(locale).compare;
  const { preferredDepartureCity, setPreferredDepartureCity } =
    useTravelPreferences();
  return (
    <label className="flex items-center gap-3 text-[15px] font-medium text-slate max-sm:w-full max-sm:justify-between">
      <span className="sm:shrink-0">{copy.city}</span>
      <select
        data-testid="compare-city"
        value={preferredDepartureCity}
        onChange={(e) =>
          setPreferredDepartureCity(e.target.value as DepartureHubSlug)
        }
        className="field w-44"
      >
        {getLocalizedDepartureHubs(locale).map((hub) => (
          <option key={hub.slug} value={hub.slug}>
            {hub.name}
          </option>
        ))}
      </select>
    </label>
  );
}
