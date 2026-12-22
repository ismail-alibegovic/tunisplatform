"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, ChevronDown, Minus, Plus, SlidersHorizontal, Tag, Users } from "lucide-react";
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
  isDateAvailableForTour,
  SEASON_MONTHS,
} from "@/lib/availability";
import { CIRCUIT_STARTS } from "@/lib/circuitFilters";
import { RETURN_BY_VALUES, type ReturnBy } from "@/lib/dayline";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { formatPartySummary, formatPriceEur, formatToursCount } from "@/lib/i18n/formatting";
import { tx } from "@/lib/i18n/catalog";
import { fill } from "@/lib/i18n/pages";
import { getPackagesCopy } from "@/lib/i18n/packages";
import { getSiteCopy } from "@/lib/i18n/site";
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

export type HeroDuration = DurationFilter;

export interface HeroPhoto {
  src: string;
  position?: string;
}

const MAX_ADULTS = 12;
const MAX_CHILDREN = 8;
const BASE = parseInitialCatalogueFilters({});
const FIELD = "field field-bare";
/** A hairline before a cell: beside it on a wide bar, none at the start of a phone row. */
const SPLIT = "border-sand/70";
/** The length list also offers the circuits, which have a page of their own. */
type HeroChoice = HeroDuration | "circuit";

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
        {label} <span className="lg:max-xl:sr-only">· {note}</span>
      </p>
      <div className="flex h-11 items-center gap-1 max-lg:gap-3">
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
  circuits = [],
  photos,
  seasonPhotos,
  initialSeason,
  offer,
}: {
  tours: Tour[];
  /** Multi-day circuits: chosen from the same length list, searched on their own page. */
  circuits?: Tour[];
  photos: Record<HeroDuration, HeroPhoto>;
  /** The opening photo for each time of year. */
  seasonPhotos: Record<Season, HeroPhoto>;
  /** The season on the day the page was built, until the browser knows better. */
  initialSeason: Season;
  /** The largest package discount and the lowest package price per adult. */
  offer: { percent: number; price: number };
}) {
  const router = useRouter();
  const { locale } = useLocale();
  const { hero: copy } = getSiteCopy(locale);
  const packages = getPackagesCopy(locale);
  // The packages lead; the photo and the second link follow the time of year.
  const { season: travelSeason } = useTravelSeason(initialSeason);
  const seasonal = copy.seasons[travelSeason];
  const { preferredDepartureCity: city, setPreferredDepartureCity } =
    useTravelPreferences();
  const today = useToday();

  const [choice, setChoice] = useState<HeroChoice>("all");
  const duration: HeroDuration = choice === "circuit" ? "all" : choice;
  const isCircuit = choice === "circuit";
  const [season, setSeason] = useState<SeasonFilter>("all");
  const [moreFilters, setMoreFilters] = useState(false);
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [date, setDate] = useState("");
  const [category, setCategory] = useState<ExperienceCategorySlug | "all">(
    "all",
  );
  const [returnBy, setReturnBy] = useState<ReturnBy>("any");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  // A photo is only requested once its length of trip has been chosen.
  const [loaded, setLoaded] = useState<HeroDuration[]>(["all"]);
  const guestsRef = useRef<HTMLDivElement | null>(null);

  // The travellers panel on phones and tablets closes on a tap outside or Escape.
  useEffect(() => {
    if (!guestsOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (!guestsRef.current?.contains(event.target as Node)) setGuestsOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setGuestsOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [guestsOpen]);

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

  const count = useMemo(() => {
    const found = isCircuit
      ? circuits.filter(
          (tour) =>
            tour.departureOptions.some((o) => o.isAvailable && o.citySlug === city) &&
            (!date || isDateAvailableForTour(tour, date, city).available),
        )
      : evaluateCatalogue(
          tours,
          filters satisfies CatalogueFilters,
          "recommended",
          locale,
        ).availableTours.map(({ tour }) => tour);
    return found.length;
  }, [tours, circuits, isCircuit, filters, city, date, locale]);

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
  const chooseLength = (next: HeroChoice) => {
    setChoice(next);
    if (next !== "circuit") {
      setLoaded((prev) => (prev.includes(next) ? prev : [...prev, next]));
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isCircuit) {
      const params = new URLSearchParams();
      if ((CIRCUIT_STARTS as readonly string[]).includes(city)) params.set("from", city);
      if (date) params.set("date", date);
      const query = params.toString();
      router.push(`/${locale}/circuits${query ? `?${query}` : ""}`);
      return;
    }
    router.push(`/${locale}/tours?${serializeCatalogueFilters(filters)}`);
  };

  const discover = getDiscoverCopy(locale);
  const countLabel = isCircuit
    ? tx(
        locale,
        "{0, plural, one {# circuit} other {# circuits}}",
        "{0, plural, one {# objazd} few {# objazdy} many {# objazdów} other {# objazdu}}",
        count,
      )
    : formatToursCount(count, locale);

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
              locale === "en" ? "text-[clamp(2.4rem,12.2vw,4.8rem)]" : "text-[clamp(2rem,10vw,4.4rem)]",
              "font-extrabold leading-[0.94] tracking-[-0.06em] lg:text-[clamp(3.6rem,min(5.9vw,11svh),6.1rem)] lg:leading-[0.94]",
            )}
          >
            <SplitTitle parts={packages.heroTitle} />
          </h1>
          {/* The offer and the way to it are one piece: what it saves, what it costs, the button. */}
          <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-2 sm:mt-6">
            <div className="flex w-full items-center gap-3 rounded-full bg-paper py-1.5 pl-4 pr-1.5 sm:pl-1.5 text-ink shadow-[0_18px_40px_-22px_rgba(4,42,48,0.9)] sm:w-auto sm:gap-4">
              <p data-testid="hero-package-offer" className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-petrol text-ivory max-sm:hidden sm:h-12 sm:w-12">
                  <Tag className="h-5 w-5" />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block text-[16px] font-extrabold tracking-[-0.02em] sm:text-[18px]">
                    {packages.heroFrom(formatPriceEur(offer.price, locale))}
                  </span>
                  <span className="block mt-0.5 text-[12px] text-slate sm:text-[13px]">{packages.heroSave(offer.percent)}</span>
                </span>
              </p>
              <a
                href="#packages"
                data-testid="hero-packages-cta"
                className={buttonVariants({ size: "lg", className: "shrink-0 max-sm:min-h-11 max-sm:px-4 max-sm:py-2 max-sm:text-[15px]" })}
              >
                {packages.heroCta}
                <ArrowRight className="h-5 w-5 max-sm:hidden" aria-hidden="true" />
              </a>
            </div>
            <LocaleLink
              href={seasonal.cta.href.replace("{season}", travelSeason === "peak-summer" ? "summer" : travelSeason)}
              data-testid="hero-season-cta"
              className="inline-flex min-h-11 items-center gap-2 text-[17px] font-bold underline decoration-terracotta decoration-2 underline-offset-[6px] max-sm:hidden"
            >
              {seasonal.cta.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LocaleLink>
          </div>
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
          {/* Where, how long, when, who, then the button: one row on a wide
              screen, two pairs and the button on a phone. */}
          <div className="grid grid-cols-2 gap-y-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1.15fr)_minmax(0,1fr)_auto_auto_auto] lg:items-center">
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
            <Field label={copy.duration} className={cn(SPLIT, "border-l")}>
              <select
                data-testid="hero-duration-select"
                value={choice}
                onChange={(e) => chooseLength(e.target.value as HeroChoice)}
                className={FIELD}
              >
                {DURATION_FILTERS.map((value) => (
                  <option key={value} value={value}>
                    {copy.durations[value]}
                  </option>
                ))}
                {circuits.length > 0 && <option value="circuit">{copy.circuit}</option>}
              </select>
            </Field>
            <Field
              label={copy.date}
              className={cn(SPLIT, "max-lg:border-t lg:border-l")}
            >
              <span className="relative block">
                <input
                  type="date"
                  data-testid="hero-date-input"
                  min={today ?? undefined}
                  value={date}
                  onChange={(e) => chooseDate(e.target.value)}
                  className={cn(
                    FIELD,
                    "peer appearance-none text-left",
                    !date && "text-transparent focus:text-ink",
                  )}
                />
                {!date && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 flex items-center text-lg font-medium text-ink peer-focus:hidden"
                  >
                    {copy.anyDate}
                  </span>
                )}
              </span>
            </Field>

            {/* Travellers: two counters in the bar on a wide screen, a field
                that opens them on a phone or tablet. */}
            <div
              ref={guestsRef}
              className={cn("relative min-w-0 lg:contents", SPLIT, "max-lg:border-l max-lg:border-t")}
            >
              <button
                type="button"
                data-testid="hero-guests-toggle"
                aria-expanded={guestsOpen}
                aria-controls="hero-guests-panel"
                onClick={() => setGuestsOpen((open) => !open)}
                className="block w-full min-w-0 cursor-pointer px-3.5 pt-2 text-left sm:px-4 lg:hidden"
              >
                <span className="block truncate text-[13px] font-medium leading-tight text-slate">
                  {copy.guests}
                </span>
                <span className="flex h-11 items-center justify-between gap-2 text-lg font-medium">
                  <span className="flex min-w-0 items-center gap-2">
                    <Users className="h-4 w-4 shrink-0 text-petrol max-[379px]:hidden" aria-hidden="true" />
                    <span className="truncate">{formatPartySummary(adults, children, 0, locale)}</span>
                  </span>
                  <ChevronDown
                    className={cn("h-4 w-4 shrink-0 text-accent transition-transform", guestsOpen && "rotate-180")}
                    aria-hidden="true"
                  />
                </span>
              </button>
              <div
                id="hero-guests-panel"
                className={cn(
                  guestsOpen
                    ? "absolute right-0 top-full z-30 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-[1.25rem] bg-paper p-2 shadow-[0_22px_50px_-20px_rgba(4,42,48,0.55)] ring-1 ring-sand"
                    : "hidden",
                  "lg:contents",
                )}
              >
                <Stepper
                  label={copy.adults}
                  note={copy.adultsNote}
                  less={fill(copy.less, { who: copy.adults })}
                  more={fill(copy.more, { who: copy.adults })}
                  value={adults}
                  min={1}
                  max={MAX_ADULTS}
                  testId="hero-adults-count"
                  className="lg:border-l lg:border-sand/70"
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
                  className="max-lg:mt-1 max-lg:border-t max-lg:border-sand/70 lg:border-l lg:border-sand/70"
                  onChange={setChildren}
                />
                <p className="px-3.5 pb-1 pt-2 text-[13px] leading-snug text-slate lg:hidden">
                  {copy.childOffer}
                </p>
                <button
                  type="button"
                  onClick={() => setGuestsOpen(false)}
                  className={buttonVariants({ variant: "petrol", size: "md", className: "mt-2 w-full lg:hidden" })}
                >
                  {copy.guestsDone}
                </button>
              </div>
            </div>

            <button
              type="submit"
              data-testid="hero-search-submit"
              className={buttonVariants({
                variant: "petrol",
                size: "lg",
                className:
                  "col-span-2 mt-2 text-[17px] max-sm:min-h-12 max-sm:px-3 max-sm:py-2 lg:col-span-1 lg:my-1.5 lg:ml-3 lg:mr-1 lg:mt-0 lg:rounded-[1.15rem]",
              })}
            >
              {isCircuit ? copy.submitCircuit : copy.submit}
              <ArrowRight className="h-5 w-5" strokeWidth={2.25} />
            </button>

            {/* Extras, behind "More filters" on every screen. */}
            <div
              id="hero-extra-filters"
              data-testid="hero-extra-filters"
              className={cn(
                "col-span-full mt-2 grid-cols-1 border-t border-sand/70 pt-1 sm:grid-cols-3",
                moreFilters && !isCircuit ? "grid" : "hidden",
              )}
            >
              <Field label={copy.season}>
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
                className={cn(SPLIT, "max-sm:border-t sm:border-l")}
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
              <Field label={copy.interest} className={cn(SPLIT, "max-sm:border-t sm:border-l")}>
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

            {/* What the search finds now, and the way to the extras. */}
            <div className="col-span-full mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-sand/70 px-2 pt-2 text-[13px] font-medium leading-snug sm:px-4">
              {/* Seen only when nothing fits; the count is told to screen readers. */}
              <p
                data-testid="hero-results-preview"
                aria-live="polite"
                className={count === 0 ? "min-w-0 py-1.5" : "sr-only"}
              >
                {count > 0 ? countLabel : isCircuit && city === "djerba" ? copy.circuitsNone : copy.none}
              </p>
              <p
                data-testid="hero-child-offer"
                className={cn("min-w-0 py-1.5 text-slate", count === 0 && "max-lg:hidden")}
              >
                {copy.childOffer}
              </p>
              {!isCircuit && (
                <button
                  type="button"
                  data-testid="hero-more-toggle"
                  aria-expanded={moreFilters}
                  aria-controls="hero-extra-filters"
                  onClick={() => setMoreFilters((open) => !open)}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 font-bold text-petrol underline decoration-sand decoration-2 underline-offset-4 hover:decoration-terracotta"
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  {copy.moreFilters}
                </button>
              )}
            </div>
          </div>
        </form>

        <p data-testid="hero-operator-note" className="mx-auto mt-4 max-w-3xl px-3 text-center text-[15px] font-medium leading-snug sm:mt-5 sm:text-[17px]">
          {packages.heroNote}
        </p>

        <ul
          aria-label={copy.quickTitle}
          className="mt-2 hidden flex-wrap items-center justify-center gap-x-7 gap-y-1 sm:flex"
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
