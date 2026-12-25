"use client";

import { LOCALE_REGISTRY } from "@/config/locales";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Columns3, Plus, X } from "lucide-react";
import { CityPicker } from "@/components/compare/CompareView";
import {
  CompareLayout,
  type CompareRow,
} from "@/components/compare/CompareLayout";
import {
  formatOperatingMonths,
  formatSeasonList,
} from "@/components/tour-detail/tourDetailFormat";
import { buttonVariants } from "@/components/ui/Button";
import { DemoNote } from "@/components/ui/DemoNote";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { isCircuitDuration } from "@/lib/circuitSeason";
import { getCircuitCover } from "@/lib/circuitView";
import { circuitSeasonLabel } from "@/lib/i18n/formatting";
import {
  formatDaysCount,
  formatNightsCount,
  formatPriceEur,
} from "@/lib/i18n/formatting";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { fill } from "@/lib/i18n/pages";
import { tx } from "@/lib/i18n/catalog";
import { inclusionLabel, inclusionsFor } from "@/lib/inclusions";
import { getTourPath } from "@/lib/publicCatalogue";
import {
  getChildUnitPrice,
  getEffectiveChildMaxAge,
} from "@/lib/pricing";
import { MAX_COMPARE_TOURS } from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { DepartureHubSlug, Tour, TourType } from "@/types/domain";

export const circuitCompareHref = (locale: string, slugs: string[]) =>
  `/${locale}/compare?kind=circuits${slugs.length ? `&circuits=${slugs.join(",")}` : ""}`;

/** One column: the chosen town's departure, or the route's own first one. */
function getColumn(tour: Tour, city: DepartureHubSlug) {
  const open = tour.departureOptions.filter((o) => o.isAvailable);
  const option =
    open.find((o) => o.citySlug === city) ??
    open.find((o) => o.citySlug === tour.primaryDepartureCity) ??
    open[0];
  const tierOf = (type: TourType) => {
    const variant = option.variants.find((v) => v.tourType === type);
    const rule = variant?.priceRule;
    return {
      variant,
      amount:
        rule && rule.basis !== "on-request" && rule.adultPrice
          ? rule.adultPrice
          : null,
    };
  };
  const standard = tierOf("group");
  const vip = tierOf("private");
  const adult = standard.variant ? standard.amount : vip.amount;
  return {
    tour,
    option,
    standard,
    vip,
    adult,
    childMaxAge: getEffectiveChildMaxAge(option.variants[0]?.priceRule),
  };
}

type Column = ReturnType<typeof getColumn>;

export function CircuitCompareView({ circuits }: { circuits: Tour[] }) {
  const router = useRouter();
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale);
  const text = copy.compare;
  const shared = getDiscoverCopy(locale).compare;
  const {
    compareCircuitSlugs,
    setCompareCircuits,
    preferredDepartureCity: city,
    isHydrated,
  } = useTravelPreferences();

  const shown = circuits.map((tour) => tour.slug).join(",");
  const stored = compareCircuitSlugs.join(",");

  // Same rule as the excursions: a shared link becomes this visitor's list.
  const synced = useRef("");
  useEffect(() => {
    if (!isHydrated) return;
    if (!shown) {
      if (stored) router.replace(circuitCompareHref(locale, stored.split(",")));
    } else if (synced.current !== shown) {
      synced.current = shown;
      if (shown !== stored) setCompareCircuits(shown.split(","));
    }
  }, [isHydrated, shown, stored, locale, router, setCompareCircuits]);

  if (circuits.length === 0) {
    return (
      <div className="page-shell pb-11 sm:pb-16">
        <EmptyState
          title={text.emptyTitle}
          description={text.emptyBody}
          icon={<Columns3 className="h-5 w-5" strokeWidth={1.5} />}
          actionLabel={text.emptyCta}
          actionHref="/circuits#routes"
        />
      </div>
    );
  }

  const columns = circuits.map((tour) => getColumn(tour, city));
  const remove = (slug: string) => {
    const next = circuits.map((t) => t.slug).filter((s) => s !== slug);
    setCompareCircuits(next);
    router.replace(circuitCompareHref(locale, next), { scroll: false });
  };

  const price = (amount: number | null) =>
    amount === null ? copy.booking.onRequest : formatPriceEur(amount, locale);
  const unconfirmed = (tour: Tour) =>
    tour.confirmationStatus === "sample-unconfirmed";
  const pending = (
    <span className="mb-1 block text-[13px] font-semibold text-accent">
      {text.pending}
    </span>
  );
  const list = (items: string[], icon?: ReactNode) =>
    items.length === 0 ? (
      shared.none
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
  const weekdays = ({ option }: Column) => {
    const days = [...option.availability.availableDaysOfWeek].sort(
      (a, b) => ((a + 6) % 7) - ((b + 6) % 7),
    );
    if (days.length === 7) return text.daily;
    // 7 January 2024 was a Sunday, day 0.
    const name = new Intl.DateTimeFormat(LOCALE_REGISTRY[locale].intlLocale, { weekday: "long" });
    return days.map((d) => name.format(new Date(2024, 0, 7 + d))).join(", ");
  };

  // Facts worked out from the columns, never a recommendation.
  const only = (
    value: (column: Column) => number | null,
    pick: typeof Math.min,
  ) => {
    const values = columns.map(value);
    if (columns.length < 2 || values.some((v) => v === null)) return null;
    const best = pick(...(values as number[]));
    const hits = values.filter((v) => v === best);
    return hits.length === 1 ? columns[values.indexOf(best)].tour.slug : null;
  };
  const days = ({ tour }: Column) => tour.durationDays;
  const marks: Record<string, [string | null, string][]> = {
    adult: [[only(({ adult }) => adult, Math.min), shared.marks.cheapest]],
    length: [
      [only(days, Math.min), shared.marks.shortest],
      [only(days, Math.max), shared.marks.longest],
    ],
  };

  const rows: {
    key: string;
    label: string;
    long?: boolean;
    value: (column: Column) => ReactNode;
  }[] = [
    {
      key: "adult",
      label: text.rows.adult,
      value: ({ adult }) => (
        <span
          className={cn(
            "font-extrabold leading-tight tracking-[-0.04em]",
            adult === null ? "text-base sm:text-xl" : "text-2xl sm:text-[2rem]",
          )}
        >
          {price(adult)}
        </span>
      ),
    },
    {
      key: "child",
      label: fill(text.rows.child, { age: columns[0].childMaxAge }),
      value: ({ adult }) => price(getChildUnitPrice(adult)),
    },
    {
      key: "tiers",
      label: text.rows.tiers,
      value: ({ standard, vip }) => (
        <>
          {(
            [
              [shared.standard, standard],
              [shared.vip, vip],
            ] as const
          ).map(([name, { variant, amount }]) => (
            <span key={name} className="block sm:flex sm:gap-2">
              <span className="block text-[13px] font-normal text-slate sm:w-20 sm:text-[15px]">
                {name}
              </span>
              <span className="tabular-nums max-sm:mb-1.5 max-sm:block">
                {variant ? price(amount) : shared.notOffered}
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
              [shared.standard, "standard", Boolean(standard.variant)],
              [shared.vip, "vip", Boolean(vip.variant)],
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
      key: "length",
      label: text.rows.length,
      value: ({ tour }) => (
        <>
          <span className="block text-lg font-extrabold">
            {formatDaysCount(tour.durationDays, locale)}
          </span>
          {formatNightsCount(tour.durationDays - 1, locale)}
        </>
      ),
    },
    {
      key: "start",
      label: text.rows.start,
      value: ({ option }) =>
        option.citySlug === city ? (
          fill(copy.detail.startValue, { city: option.cityName })
        ) : (
          <span className="font-semibold text-accent">
            {fill(copy.detail.startValue, { city: option.cityName })}
          </span>
        ),
    },
    {
      key: "departs",
      label: text.rows.departs,
      value: weekdays,
    },
    {
      key: "season",
      label: text.rows.season,
      value: ({ tour }) => (
        <>
          <span className="block" data-testid={isCircuitDuration(tour.durationDays) ? "circuit-season-label" : undefined}>
            {isCircuitDuration(tour.durationDays)
              ? circuitSeasonLabel(locale, tour.campNight)
              : !tour.operatingMonths || tour.operatingMonths.length === 12
              ? shared.allYear
              : (formatOperatingMonths(tour.operatingMonths, locale) ??
                shared.allYear)}
          </span>
          {tour.recommendedSeasons.length > 0 && (
            <span className="mt-1 block text-[15px] text-slate">
              {fill(text.rows.best, {
                seasons: formatSeasonList(tour.recommendedSeasons, { locale }),
              })}
            </span>
          )}
        </>
      ),
    },
    {
      key: "places",
      label: text.rows.places,
      long: true,
      value: ({ tour }) => tour.destinationRegion,
    },
    {
      key: "sights",
      label: text.rows.sights,
      long: true,
      value: ({ tour }) =>
        list([
          ...new Set(
            tour.checkpoints
              .filter((cp) => cp.type === "attraction")
              .map((cp) => cp.title),
          ),
        ]),
    },
    {
      key: "nights",
      label: text.rows.nights,
      long: true,
      value: ({ tour }) => (
        <>
          {unconfirmed(tour) && pending}
          {list(
            tour.checkpoints
              .filter((cp) => cp.type === "overnight")
              .sort((a, b) => a.day - b.day)
              .map((cp) =>
                fill(text.night, { night: cp.day, place: cp.locationName }),
              ),
          )}
        </>
      ),
    },
    {
      key: "transport",
      label: text.rows.transport,
      long: true,
      value: ({ standard, vip }) =>
        list(
          (
            [
              [shared.standard, standard.variant],
              [shared.vip, vip.variant],
            ] as const
          ).flatMap(([name, variant]) =>
            variant?.vehicleLabel ? [`${name}: ${variant.vehicleLabel}`] : [],
          ),
        ),
    },
    {
      key: "included",
      label: text.rows.included,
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
      key: "excluded",
      label: text.rows.excluded,
      long: true,
      value: ({ tour }) =>
        list(
          tour.excluded,
          <X
            className="mt-1 h-4 w-4 shrink-0 text-accent"
            strokeWidth={2.5}
            aria-hidden="true"
          />,
        ),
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
        href: `${getTourPath(tour)}?city=${option.citySlug}`,
        cover: getCircuitCover(tour),
      }))}
      rows={rowsFor}
      marks={marks}
      removeLabel={shared.removeLabel}
      viewLabel={text.view}
      onRemove={remove}
      extra={({ slug }) =>
        circuits.find((t) => t.slug === slug)!.durationDays > 2 ? (
          <LocaleLink
            href={`/tailor-made?circuit=${slug}#request`}
            data-testid={`compare-customise-${slug}`}
            className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-bold underline decoration-terracotta decoration-2 underline-offset-[5px] hover:text-accent"
          >
            {text.customise}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LocaleLink>
        ) : null
      }
      toolbar={
        <>
          <CityPicker />
          {columns.length < MAX_COMPARE_TOURS && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {columns.length === 1 && (
                <p className="text-slate">{text.onlyOne}</p>
              )}
              <LocaleLink
                href="/circuits#routes"
                className={buttonVariants({ variant: "outline" })}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {text.addMore}
              </LocaleLink>
            </div>
          )}
        </>
      }
      notes={
        <>
          <p
            data-testid="circuit-compare-notice"
            className="mt-4 max-w-3xl text-[15px] leading-relaxed text-slate"
          >
            {copy.detail.unconfirmed}
          </p>
          <DemoNote locale={locale} className="mt-3" />
        </>
      }
    />
  );
}
