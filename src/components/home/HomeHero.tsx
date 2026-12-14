"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, ChevronDown, Clock3, MapPin, Minus, Plus, SlidersHorizontal } from "lucide-react";
import {
  evaluateCatalogue,
  type CatalogueFilters,
} from "@/components/tours/catalogueEngine";
import {
  DURATION_FILTERS,
  parseInitialCatalogueFilters,
  serializeCatalogueFilters,
  type DurationFilter,
} from "@/components/tours/catalogueFilters";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import {
  getLocalizedDepartureHubs,
  getLocalizedExperienceCategories,
} from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  getRecommendedSeasonsForMonth,
  getSeasonLabel,
  SEASON_MONTHS,
} from "@/lib/availability";
import { RETURN_BY_VALUES, type ReturnBy } from "@/lib/dayline";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { formatPriceEur, formatToursCount } from "@/lib/i18n/formatting";
import { fill } from "@/lib/i18n/pages";
import { getSiteCopy } from "@/lib/i18n/site";
import { getChildUnitPrice, getStartingPriceForTour } from "@/lib/pricing";
import { useToday } from "@/lib/useToday";
import { cn } from "@/lib/utils";
import {
  SEASON_FILTERS,
  type DepartureHubSlug,
  type ExperienceCategorySlug,
  type SeasonFilter,
  type Tour,
} from "@/types/domain";

export type HeroDuration = DurationFilter;

export interface HeroPhoto {
  src: string;
  position?: string;
}

const MAX_ADULTS = 12;
const MAX_CHILDREN = 8;
const BASE = parseInitialCatalogueFilters({});
const FIELD =
  "mt-0.5 h-11 w-full min-w-0 cursor-pointer rounded-xl border border-ink/25 bg-white px-2.5 text-[15px] font-semibold text-ink transition-colors hover:border-ink max-sm:border-sand max-sm:bg-linen/45 max-sm:text-base";

function Field({
  label,
  icon,
  className,
  children,
}: {
  label: string;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("min-w-0 text-[13px] font-medium leading-tight text-slate", className)}>
      <span className="flex min-w-0 items-center gap-1.5 max-sm:mb-1 max-sm:font-semibold">
        {icon && <span className="text-accent sm:hidden" aria-hidden="true">{icon}</span>}
        <span className="truncate">{label}</span>
      </span>
      {children}
    </label>
  );
}

function Stepper({
  label,
  note,
  less,
  more,
  value,
  min,
  max,
  testId,
  onChange,
}: {
  label: string;
  note: string;
  less: string;
  more: string;
  value: number;
  min: number;
  max: number;
  testId: string;
  onChange: (value: number) => void;
}) {
  const button =
    "inline-flex h-11 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-linen disabled:cursor-default disabled:opacity-30";
  return (
    <div
      role="group"
      aria-label={`${label}, ${note}`}
      className="min-w-0 text-[13px] leading-tight"
    >
      <p className="truncate font-medium text-slate">
        <span className="font-bold text-ink">{label}</span> {note}
      </p>
      <div className="mt-0.5 flex h-11 items-center justify-between rounded-xl border border-ink/25 bg-white">
        <button
          type="button"
          aria-label={less}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className={button}
        >
          <Minus className="h-4 w-4" strokeWidth={2.5} />
        </button>
        <span
          aria-live="polite"
          data-testid={testId}
          className="text-base font-bold tabular-nums"
        >
          {value}
        </span>
        <button
          type="button"
          aria-label={more}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className={button}
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

export function HomeHero({
  tours,
  photos,
}: {
  tours: Tour[];
  photos: Record<HeroDuration, HeroPhoto>;
}) {
  const router = useRouter();
  const { locale } = useLocale();
  const { hero: copy, demo } = getSiteCopy(locale);
  const { preferredDepartureCity: city, setPreferredDepartureCity } =
    useTravelPreferences();
  const today = useToday();

  const [duration, setDuration] = useState<HeroDuration>("all");
  const [season, setSeason] = useState<SeasonFilter>("all");
  const [moreFilters, setMoreFilters] = useState(false);
  const [date, setDate] = useState("");
  const [category, setCategory] = useState<ExperienceCategorySlug | "all">(
    "all",
  );
  const [returnBy, setReturnBy] = useState<ReturnBy>("any");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  // A photo is only requested once its length of trip has been chosen.
  const [loaded, setLoaded] = useState<HeroDuration[]>(["all"]);

  const filters = useMemo(
    () => ({
      ...BASE,
      city,
      duration,
      season,
      date,
      category,
      returnBy,
      adults: String(adults),
      children: children > 0 ? String(children) : "",
      travellers: String(adults + children),
    }),
    [city, duration, season, date, category, returnBy, adults, children],
  );

  const { count, price } = useMemo(() => {
    const found = evaluateCatalogue(
      tours,
      filters satisfies CatalogueFilters,
      "recommended",
      locale,
    ).availableTours;
    const prices = found.flatMap(({ tour }) => {
      const start = getStartingPriceForTour(tour, city, locale);
      return start.amount === null ? [] : [start.amount];
    });
    return {
      count: found.length,
      price: prices.length > 0 ? Math.min(...prices) : null,
    };
  }, [tours, filters, city, locale]);

  // The date and the time of year always agree: the last one changed wins.
  const chooseDate = (value: string) => {
    setDate(value);
    const month = Number(value.slice(5, 7));
    if (month) setSeason(getRecommendedSeasonsForMonth(month)[0] ?? "all");
  };
  const chooseSeason = (value: SeasonFilter) => {
    setSeason(value);
    const month = Number(date.slice(5, 7));
    if (month && value !== "all" && !SEASON_MONTHS[value].includes(month)) {
      setDate("");
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    router.push(`/${locale}/tours?${serializeCatalogueFilters(filters)}`);
  };

  return (
    <section className="px-2 sm:px-4">
      <div className="on-dark relative isolate text-ivory sm:overflow-hidden sm:rounded-[2.25rem] sm:bg-petrol-deep">
        <div className="grid gap-x-10 max-sm:relative sm:gap-y-5 sm:p-8 lg:min-h-[min(calc(100svh-7rem),50rem)] lg:grid-cols-[minmax(0,1fr)_25.5rem] lg:grid-rows-[1fr_auto] lg:gap-x-12 lg:p-10 xl:grid-cols-[minmax(0,1fr)_28rem] xl:pl-14">
          <div data-testid="hero-photo" className="absolute inset-0 -z-10 isolate overflow-hidden rounded-[1.75rem] bg-petrol-deep max-sm:[grid-area:1/1/3/2] sm:rounded-none">
            {loaded.map((key) => (
              <Image
                key={key}
                src={photos[key].src}
                alt=""
                fill
                priority={key === "all"}
                sizes="100vw"
                style={{ objectPosition: photos[key].position }}
                className={cn(
                  "-z-20 object-cover transition-opacity max-sm:origin-bottom max-sm:scale-105 duration-700",
                  key === duration ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(4,42,48,0.04)_10%,rgba(4,42,48,0.58)_55%,rgba(4,42,48,0.96)_100%)] sm:bg-[linear-gradient(180deg,rgba(4,42,48,0.55)_0%,rgba(4,42,48,0.25)_45%,rgba(4,42,48,0.75)_100%)] lg:bg-[linear-gradient(90deg,rgba(4,42,48,0.72)_0%,rgba(4,42,48,0.25)_60%,rgba(4,42,48,0.1)_100%)]"
            />
          </div>

          <h1 className="row-start-1 px-6 pt-36 text-[clamp(2.35rem,10.5vw,4.6rem)] max-sm:text-[clamp(2.45rem,11.05vw,3.45rem)] font-extrabold leading-[0.94] tracking-[-0.06em] sm:row-auto sm:px-0 sm:pt-0 lg:self-end lg:text-[clamp(3.9rem,6.5vw,6.9rem)]">
            <SplitTitle parts={copy.title} />
          </h1>

          <div className="row-start-2 px-6 pb-10 pt-3 sm:order-last sm:row-auto sm:px-0 sm:pb-0 sm:pt-0">
            <p className="max-w-[31ch] text-base font-medium leading-snug text-ivory/95 sm:hidden">{copy.mobileSupport}</p>
            <p className="hidden max-w-md text-[17px] font-medium leading-relaxed sm:block">
              {copy.support}
            </p>
            <ul
              aria-label={copy.quickTitle}
              className="mt-4 hidden flex-wrap gap-2 sm:flex"
            >
              {copy.quick.map((link) => (
                <li key={link.href}>
                  <LocaleLink
                    href={link.href}
                    className="inline-flex min-h-11 items-center rounded-full border border-ivory/60 bg-petrol-deep/45 px-4 text-[15px] font-semibold transition-colors hover:bg-ivory hover:text-petrol-deep"
                  >
                    {link.label}
                  </LocaleLink>
                </li>
              ))}
            </ul>
          </div>

          <form
            id="book"
            data-testid="hero-search-form"
            aria-label={copy.formLabel}
            onSubmit={onSubmit}
            className="rounded-[1.5rem] bg-ivory p-3 text-ink shadow-[0_24px_60px_-24px_rgba(4,42,48,0.75)] max-sm:relative max-sm:-mt-4 max-sm:mx-2 max-sm:border max-sm:border-sand/70 max-sm:bg-[#fffcf7] max-sm:p-3.5 max-sm:shadow-[0_14px_30px_-22px_rgba(4,42,48,0.52)] sm:p-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center"
          >
            <div className="hidden flex-wrap items-baseline justify-between gap-x-4 sm:flex">
              <h2 className="text-[1.45rem] leading-tight sm:text-[1.7rem]">
                {copy.cardTitle}
              </h2>
              <p
                data-testid="hero-child-offer"
                className="text-[13px] font-bold text-accent sm:text-sm"
              >
                {copy.childOffer}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 sm:mt-4 sm:gap-y-3">
              <Field label={copy.city} icon={<MapPin className="h-3.5 w-3.5" />}>
                <select
                  data-testid="hero-city-select"
                  value={city}
                  onChange={(e) =>
                    setPreferredDepartureCity(e.target.value as DepartureHubSlug)
                  }
                  className={FIELD}
                >
                  {getLocalizedDepartureHubs(locale).map((hub) => (
                    <option key={hub.slug} value={hub.slug}>
                      {hub.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={copy.duration} icon={<Clock3 className="h-3.5 w-3.5" />}>
                <select
                  data-testid="hero-duration-select"
                  value={duration}
                  onChange={(e) => {
                    const next = e.target.value as HeroDuration;
                    setDuration(next);
                    setLoaded((prev) =>
                      prev.includes(next) ? prev : [...prev, next],
                    );
                  }}
                  className={FIELD}
                >
                  {DURATION_FILTERS.map((value) => (
                    <option key={value} value={value}>
                      {copy.durations[value]}
                    </option>
                  ))}
                </select>
              </Field>
              <button
                type="button"
                aria-expanded={moreFilters}
                aria-controls="hero-more-filters"
                onClick={() => setMoreFilters((open) => !open)}
                className="col-span-2 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg px-1 text-sm font-bold text-petrol sm:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.moreFilters}
                <ChevronDown className={cn("h-4 w-4", moreFilters && "rotate-180")} />
              </button>
              <div id="hero-more-filters" className={cn("sm:contents", moreFilters ? "contents" : "hidden")}>
                <Field label={copy.season} className="max-sm:col-span-2">
                  <select
                    data-testid="hero-season-select"
                    value={season}
                    onChange={(e) => chooseSeason(e.target.value as SeasonFilter)}
                    className={FIELD}
                  >
                    {SEASON_FILTERS.map((value) => (
                      <option key={value} value={value}>
                        {getSeasonLabel(value, locale)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={copy.date} className="max-sm:col-span-2">
                  <input
                    type="date"
                    data-testid="hero-date-input"
                    min={today ?? undefined}
                    value={date}
                    onChange={(e) => chooseDate(e.target.value)}
                    className={cn(FIELD, "appearance-none")}
                  />
                </Field>
                <Stepper
                  label={copy.adults}
                  note={copy.adultsNote}
                  less={fill(copy.less, { who: copy.adults })}
                  more={fill(copy.more, { who: copy.adults })}
                  value={adults}
                  min={1}
                  max={MAX_ADULTS}
                  testId="hero-adults-count"
                  onChange={setAdults}
                />
                <Stepper
                  label={copy.children}
                  note={copy.childrenNote}
                  less={fill(copy.less, { who: copy.children })}
                  more={fill(copy.more, { who: copy.children })}
                  value={children}
                  min={0}
                  max={MAX_CHILDREN}
                  testId="hero-children-count"
                  onChange={setChildren}
                />
                <Field label={getDiscoverCopy(locale).returnBy.title} className="max-sm:col-span-2">
                  <select
                    data-testid="hero-return-select"
                    value={returnBy}
                    onChange={(e) => setReturnBy(e.target.value as ReturnBy)}
                    className={FIELD}
                  >
                    {RETURN_BY_VALUES.map((value) => (
                      <option key={value} value={value}>
                        {getDiscoverCopy(locale).returnBy.options[value]}
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="max-sm:col-span-2">
                  <Field label={copy.interest}>
                    <select
                      data-testid="hero-category-select"
                      value={category}
                      onChange={(e) =>
                        setCategory(
                          e.target.value as ExperienceCategorySlug | "all",
                        )
                      }
                      className={FIELD}
                    >
                      <option value="all">{copy.anyInterest}</option>
                      {getLocalizedExperienceCategories(locale).map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              </div>
            </div>

            <button
              type="submit"
              data-testid="hero-search-submit"
              className={buttonVariants({
                size: "lg",
                className: "w-full text-[17px] max-sm:mt-1.5 max-sm:min-h-12 max-sm:py-2.5 sm:mt-4",
              })}
            >
              {copy.submit}
              <ArrowRight className="h-5 w-5" strokeWidth={2.25} />
            </button>
            <p
              data-testid="hero-results-preview"
              aria-live="polite"
              className="mt-2 text-center text-xs font-medium leading-snug sm:mt-2.5 sm:text-sm"
            >
              {count === 0 ? (
                copy.none
              ) : (
                <>
                  <span className="font-bold">
                    {formatToursCount(count, locale)}
                  </span>
                  {price !== null && (
                    <>
                      {" "}
                      {copy.from} {formatPriceEur(price, locale)}{" "}
                      {copy.perAdult}, {formatPriceEur(getChildUnitPrice(price), locale)}{" "}
                      {copy.perChild} · {demo.rates}
                    </>
                  )}
                </>
              )}
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
