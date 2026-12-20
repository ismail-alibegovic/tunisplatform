"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Minus, Plus, SlidersHorizontal } from "lucide-react";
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
import { getStartingPriceForTour } from "@/lib/pricing";
import { useTravelSeason } from "@/lib/useTravelSeason";
import { useToday } from "@/lib/useToday";
import { cn } from "@/lib/utils";
import {
  SEASON_FILTERS,
  type DepartureHubSlug,
  type ExperienceCategorySlug,
  type Season,
  type SeasonFilter,
  type Tour,
} from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

export type HeroDuration = DurationFilter;

export interface HeroPhoto {
  src: string;
  position?: string;
}

const MAX_ADULTS = 12;
const MAX_CHILDREN = 8;
const BASE = parseInitialCatalogueFilters({});
const FIELD = "field field-bare";
/** Hairlines between the cells: beside them, above them on phones, above the second row. */
const SPLIT = "border-l border-sand/70";
const WIDE = "max-sm:col-span-3 max-sm:border-l-0 max-sm:border-t max-sm:border-sand/70";
const LOWER = "lg:mt-2 lg:border-t lg:border-t-sand/70";

/** One cell of the search bar: a small label above a value without a box. */
function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("block min-w-0 px-3.5 pt-2 sm:px-4", className)}>
      <span className="block truncate text-[13px] font-medium leading-tight text-slate">
        {label}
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
  className,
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
  className?: string;
  onChange: (value: number) => void;
}) {
  const button =
    "inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-linen transition-colors hover:bg-linen-deep disabled:cursor-default disabled:opacity-35 max-lg:h-11 max-lg:w-11";
  return (
    <div
      role="group"
      aria-label={`${label}, ${note}`}
      className={cn("min-w-0 px-3.5 pt-2 sm:px-4", className)}
    >
      <p className="truncate text-[13px] font-medium leading-tight text-slate">
        {label} <span className="max-xl:sr-only">· {note}</span>
      </p>
      <div className="flex h-11 items-center gap-1 max-lg:justify-between">
        <button
          type="button"
          aria-label={less}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className={cn(button, "lg:-ml-1")}
        >
          <Minus className="h-4 w-4" strokeWidth={2.5} />
        </button>
        <span
          aria-live="polite"
          data-testid={testId}
          className="min-w-7 text-center text-lg font-extrabold tabular-nums"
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
  seasonPhotos,
  initialSeason,
}: {
  tours: Tour[];
  photos: Record<HeroDuration, HeroPhoto>;
  /** The opening photo for each time of year. */
  seasonPhotos: Record<Season, HeroPhoto>;
  /** The season on the day the page was built, until the browser knows better. */
  initialSeason: Season;
}) {
  const router = useRouter();
  const { locale } = useLocale();
  const { hero: copy, demo } = getSiteCopy(locale);
  // One homepage, read for the time of year: excursions in summer, journeys in
  // the cool months, both in spring. The season is a guide, never a date promise.
  const { season: travelSeason } = useTravelSeason(initialSeason);
  const seasonal = copy.seasons[travelSeason];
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

  const discover = getDiscoverCopy(locale);

  return (
    <section className="px-2 sm:px-4">
      {/* The headline stands in the sky, so the fort stays in full light. */}
      <div
        data-testid="hero-photo"
        className="on-dark relative isolate h-[clamp(20.5rem,53svh,29rem)] overflow-hidden rounded-[1.75rem] bg-petrol text-ivory sm:h-[34rem] sm:rounded-[2.25rem] lg:h-[clamp(29rem,calc(100svh-10.75rem),48rem)]"
      >
        {loaded.map((key) => (
          <Image
            key={key}
            src={key === "all" ? seasonPhotos[travelSeason].src : photos[key].src}
            alt=""
            fill
            priority={key === "all"}
            sizes="100vw"
            style={{
              objectPosition:
                key === "all" ? seasonPhotos[travelSeason].position : photos[key].position,
            }}
            className={cn(
              "-z-20 object-cover transition-opacity duration-700",
              key === duration ? "opacity-100" : "opacity-0",
            )}
          />
        ))}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(7,61,69,0.92)_0%,rgba(7,61,69,0.74)_26%,rgba(7,61,69,0)_58%)]"
        />

        <div className="page-shell pt-7 max-sm:px-5 sm:pt-11 lg:pt-[clamp(2rem,5.5svh,3.5rem)]">
          <h1
            className={cn(
                            tx(locale, "text-[clamp(2.4rem,12.2vw,4.8rem)]", "text-[clamp(2rem,10vw,4.4rem)]"),
              "font-extrabold leading-[0.94] tracking-[-0.06em] lg:text-[clamp(3.6rem,min(5.9vw,11svh),6.1rem)] lg:leading-[0.94]",
            )}
          >
            <SplitTitle parts={seasonal.title} />
          </h1>
          <p
            data-testid="hero-season-support"
            data-season={travelSeason}
            className="mt-3 max-w-[34ch] text-[15px] font-medium leading-snug sm:mt-4 sm:max-w-xl sm:text-[17px] sm:leading-relaxed"
          >
            {seasonal.support}
          </p>
          {seasonal.cta && (
            <LocaleLink
              href={seasonal.cta.href.replace("{season}", travelSeason === "peak-summer" ? "summer" : travelSeason)}
              data-testid="hero-season-cta"
              className="mt-4 inline-flex min-h-11 items-center gap-2 text-[15px] font-bold underline decoration-terracotta decoration-2 underline-offset-[6px] sm:text-[17px]"
            >
              {seasonal.cta.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LocaleLink>
          )}
        </div>
      </div>

      <div className="page-shell relative z-10 max-sm:px-2">
        <form
          id="book"
          data-testid="hero-search-form"
          aria-label={copy.formLabel}
          onSubmit={onSubmit}
          className="-mt-9 rounded-[1.5rem] bg-paper p-2 text-ink shadow-[0_22px_50px_-26px_rgba(4,42,48,0.6)] sm:-mt-20 sm:rounded-[1.75rem] sm:p-3"
        >
          <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_3rem] gap-x-2 sm:grid-cols-3 sm:gap-x-0 sm:gap-y-1 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto_auto_auto]">
            <Field label={copy.city}>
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
            <Field label={copy.duration} className={cn(SPLIT, "max-sm:col-span-2")}>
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
              aria-label={copy.moreFilters}
              aria-expanded={moreFilters}
              aria-controls="hero-more-filters hero-extra-filters"
              onClick={() => setMoreFilters((open) => !open)}
              className={cn(
                "order-2 mt-2 grid h-12 w-12 cursor-pointer place-items-center rounded-full transition-colors sm:hidden",
                moreFilters ? "bg-petrol text-ivory" : "bg-linen text-petrol",
              )}
            >
              <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            </button>
            <div
              id="hero-more-filters"
              className={cn("sm:contents", moreFilters ? "contents" : "hidden")}
            >
              <Field label={copy.date} className={cn(SPLIT, WIDE)}>
                <input
                  type="date"
                  data-testid="hero-date-input"
                  min={today ?? undefined}
                  value={date}
                  onChange={(e) => chooseDate(e.target.value)}
                  className={cn(FIELD, "appearance-none text-left")}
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
                className="max-sm:border-t max-sm:border-sand/70 lg:border-l lg:border-sand/70"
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
                className="max-sm:col-span-2 max-sm:border-t max-sm:border-sand/70 sm:border-l sm:border-sand/70"
                onChange={setChildren}
              />
            </div>
            {/* Extras: behind "More filters" on every screen, so the first row
                is where, how long, when and who. */}
            <div
              id="hero-extra-filters"
              data-testid="hero-extra-filters"
              className={moreFilters ? "contents" : "hidden"}
            >
              <Field
                label={copy.season}
                className={cn(WIDE, LOWER, "sm:max-lg:border-l sm:max-lg:border-sand/70")}
              >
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
              <Field
                label={discover.returnBy.title}
                className={cn(WIDE, LOWER, "lg:border-l lg:border-l-sand/70")}
              >
                <select
                  data-testid="hero-return-select"
                  value={returnBy}
                  onChange={(e) => setReturnBy(e.target.value as ReturnBy)}
                  className={FIELD}
                >
                  {RETURN_BY_VALUES.map((value) => (
                    <option key={value} value={value}>
                      {discover.returnBy.options[value]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={copy.interest} className={cn(SPLIT, WIDE, LOWER)}>
                <select
                  data-testid="hero-category-select"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ExperienceCategorySlug | "all")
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

            <button
              type="submit"
              data-testid="hero-search-submit"
              className={buttonVariants({
                size: "lg",
                className:
                  "order-1 col-span-2 mt-2 text-[17px] max-sm:min-h-12 max-sm:px-3 max-sm:py-2 sm:order-none sm:col-span-1 sm:m-2 lg:col-start-6 lg:row-start-1 lg:my-1.5 lg:ml-3 lg:mr-1 lg:rounded-[1.15rem]",
              })}
            >
              {copy.submit}
              <ArrowRight className="h-5 w-5" strokeWidth={2.25} />
            </button>

            <div className="order-3 col-span-3 flex flex-wrap items-center justify-center gap-x-4 px-2 pb-1 pt-2 text-center text-[13px] font-medium leading-snug sm:justify-between sm:px-4 sm:text-left sm:order-none lg:col-span-3 lg:mt-2 lg:w-0 lg:min-w-full lg:border-l lg:border-t lg:border-sand/70 lg:pt-3">
              <p data-testid="hero-results-preview" aria-live="polite">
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
                        {copy.from} {formatPriceEur(price, locale)} {copy.perAdult} · {demo.rates}
                      </>
                    )}
                  </>
                )}
              </p>
              <button
                type="button"
                data-testid="hero-more-toggle"
                aria-expanded={moreFilters}
                aria-controls="hero-extra-filters"
                onClick={() => setMoreFilters((open) => !open)}
                className="hidden min-h-11 cursor-pointer items-center gap-1.5 font-bold text-petrol underline decoration-sand decoration-2 underline-offset-4 hover:decoration-terracotta sm:inline-flex"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                {copy.moreFilters}
              </button>
              <p
                data-testid="hero-child-offer"
                className="hidden text-slate sm:block"
              >
                {copy.childOffer}
              </p>
            </div>
          </div>
        </form>

        <ul
          aria-label={copy.quickTitle}
          className="mt-5 hidden flex-wrap items-center justify-center gap-x-7 gap-y-1 sm:flex"
        >
          {copy.quick.map((link) => (
            <li key={link.href}>
              <LocaleLink
                href={link.href}
                className="inline-flex min-h-11 items-center text-[15px] font-bold underline decoration-sand decoration-2 underline-offset-[7px] transition-colors hover:decoration-terracotta"
              >
                {link.label}
              </LocaleLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
