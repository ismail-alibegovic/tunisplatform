"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, ChevronDown, Minus, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { DEFAULT_COUNTRY_SLUG } from "@/config/countries";
import {
  DEPARTURE_HUBS,
  getLocalizedExperienceCategories,
} from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getDaySpan } from "@/lib/dayline";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getSiteCopy } from "@/lib/i18n/site";
import { getViewPrice, resolveViewCity, type TourView } from "@/lib/tourView";
import { cn, toIsoDateString } from "@/lib/utils";
import {
  SEASON_FILTERS,
  type DepartureHubSlug,
  type ExperienceCategorySlug,
  type SeasonFilter,
} from "@/types/domain";

export type HeroDuration = "short" | "half-day" | "full-day" | "two-day";

const DURATIONS: HeroDuration[] = [
  "short",
  "half-day",
  "full-day",
  "two-day",
];

export interface HeroExample {
  view: TourView;
  photo: string;
  position?: string;
}

const MAX_TRAVELLERS = 12;

/** A word in the sentence that is really a native select. */
function SentenceSelect<T extends string>({
  id,
  testId,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  testId: string;
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const current = options.find((o) => o.value === value)?.label ?? "";
  return (
    <span className="relative inline-flex items-baseline gap-1 whitespace-nowrap border-b-[3px] border-terracotta transition-colors hover:border-ivory has-focus-visible:rounded-md has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ivory">
      <em className="not-italic">
        <span className="italic">{current}</span>
      </em>
      <ChevronDown
        aria-hidden="true"
        className="h-[0.5em] w-[0.5em] self-center"
        strokeWidth={3}
      />
      <select
        id={id}
        data-testid={testId}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base font-medium text-ink opacity-0"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </span>
  );
}

export function HomeHero({
  examples,
}: {
  examples: Record<HeroDuration, HeroExample>;
}) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const copy = getSiteCopy(locale).hero;
  const { preferredDepartureCity, setPreferredDepartureCity } =
    useTravelPreferences();

  const [duration, setDuration] = useState<HeroDuration>("half-day");
  const [season, setSeason] = useState<SeasonFilter>("summer");
  const [showMore, setShowMore] = useState(false);
  const [date, setDate] = useState("");
  const [category, setCategory] = useState<ExperienceCategorySlug | "all">(
    "all",
  );
  const [travellers, setTravellers] = useState(2);

  const city = preferredDepartureCity;
  const example = examples[duration];
  const exampleCity = resolveViewCity(example.view, city);
  const departure = example.view.departures[exampleCity];
  const span = departure ? getDaySpan(departure.out, departure.back) : null;
  const price = getViewPrice(example.view, exampleCity);
  const twoDays = example.view.durationDays > 1;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams({
      country: DEFAULT_COUNTRY_SLUG,
      city,
      duration,
    });
    if (season !== "all") params.set("season", season);
    if (date) params.set("date", date);
    if (category !== "all") params.set("category", category);
    if (showMore) params.set("travellers", String(travellers));
    router.push(`/${locale}/tours?${params.toString()}`);
  };

  const fieldClass =
    "mt-1 h-11 w-full min-w-0 rounded-xl border-0 bg-ivory px-3 text-[15px] font-semibold text-ink";

  return (
    <section className="px-2 sm:px-4">
      <div className="on-dark relative isolate flex min-h-[calc(100svh-5.25rem)] flex-col justify-between gap-10 overflow-hidden rounded-[1.75rem] bg-petrol-deep px-5 pb-6 pt-8 text-ivory sm:rounded-[2.25rem] sm:px-10 sm:pb-9 sm:pt-12 lg:min-h-[min(calc(100svh-6rem),60rem)] lg:px-14 lg:pt-14">
        {DURATIONS.map((key) => (
          <Image
            key={key}
            src={examples[key].photo}
            alt=""
            fill
            priority={key === "half-day"}
            loading={key === "half-day" ? undefined : "lazy"}
            sizes="100vw"
            style={{ objectPosition: examples[key].position }}
            className={cn(
              "-z-20 object-cover transition-opacity duration-700",
              key === duration ? "opacity-100" : "opacity-0",
            )}
          />
        ))}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(4,42,48,0.35)_0%,rgba(4,42,48,0.12)_40%,rgba(4,42,48,0.9)_100%)]"
        />

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <h1 className="max-w-[9.5em] text-[clamp(3.1rem,9.2vw,9rem)] font-extrabold leading-[0.92] tracking-[-0.06em]">
            <SplitTitle parts={copy.title} />
          </h1>
          <div className="max-w-sm lg:pt-3">
            <p className="text-[17px] font-medium leading-relaxed">
              {copy.support}
            </p>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-bold">
              <LocaleLink
                href="/tours"
                className="inline-flex min-h-11 items-center underline decoration-terracotta decoration-2 underline-offset-[6px] hover:decoration-ivory"
              >
                {copy.primary}
              </LocaleLink>
              <LocaleLink
                href="/collections/short-experiences"
                className="inline-flex min-h-11 items-center underline decoration-terracotta decoration-2 underline-offset-[6px] hover:decoration-ivory"
              >
                {copy.secondary}
              </LocaleLink>
            </div>
          </div>
        </div>

        <form
          data-testid="hero-search-form"
          aria-label={copy.formLabel}
          onSubmit={onSubmit}
        >
          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <p className="font-display flex flex-wrap items-baseline gap-x-[0.28em] gap-y-2 text-[clamp(1.7rem,3.25vw,3.3rem)] leading-[1.15] tracking-[-0.045em]">
              <span>{copy.s1}</span>
              <SentenceSelect
                id="hero-duration"
                testId="hero-duration-select"
                label={copy.durationLabel}
                value={duration}
                onChange={setDuration}
                options={DURATIONS.map((value) => ({
                  value,
                  label: copy.durations[value],
                }))}
              />
              <span>{copy.s2}</span>
              <SentenceSelect<DepartureHubSlug>
                id="hero-city"
                testId="hero-city-select"
                label={copy.cityLabel}
                value={city}
                onChange={setPreferredDepartureCity}
                options={DEPARTURE_HUBS.map((hub) => ({
                  value: hub.slug,
                  label: copy.cities[hub.slug],
                }))}
              />
              {copy.s3 && <span>{copy.s3}</span>}
              <SentenceSelect<SeasonFilter>
                id="hero-season"
                testId="hero-season-select"
                label={copy.seasonLabel}
                value={season}
                onChange={setSeason}
                options={SEASON_FILTERS.map((value) => ({
                  value,
                  label: copy.seasons[value],
                }))}
              />
            </p>
            <div className="flex shrink-0 flex-col items-start gap-1 xl:items-end">
              <button
                type="submit"
                data-testid="hero-search-submit"
                className={buttonVariants({
                  size: "lg",
                  className: "w-full px-8 text-base sm:w-auto",
                })}
              >
                {copy.submit}
                <ArrowRight className="h-5 w-5" strokeWidth={2.25} />
              </button>
              <button
                type="button"
                aria-expanded={showMore}
                aria-controls="hero-more"
                onClick={() => setShowMore((v) => !v)}
                className="min-h-11 cursor-pointer text-sm font-semibold underline-offset-4 hover:underline xl:min-h-8"
              >
                {showMore ? copy.fewerOptions : copy.moreOptions}
              </button>
            </div>
          </div>

          {showMore && (
            <div
              id="hero-more"
              className="mt-4 grid gap-4 rounded-2xl bg-petrol-deep/80 p-4 sm:grid-cols-3"
            >
              <label className="text-sm font-medium">
                {copy.date}
                <input
                  type="date"
                  data-testid="hero-date-input"
                  min={toIsoDateString(new Date())}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={fieldClass}
                />
              </label>
              <label className="text-sm font-medium">
                {copy.interest}
                <select
                  data-testid="hero-category-select"
                  value={category}
                  onChange={(e) =>
                    setCategory(
                      e.target.value as ExperienceCategorySlug | "all",
                    )
                  }
                  className={fieldClass}
                >
                  <option value="all">{copy.anyInterest}</option>
                  {getLocalizedExperienceCategories(locale).map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="text-sm font-medium">
                {copy.travellers}
                <div className="mt-1 flex h-11 items-center justify-between rounded-xl bg-ivory text-ink">
                  <button
                    type="button"
                    aria-label={copy.fewer}
                    disabled={travellers <= 1}
                    onClick={() => setTravellers((n) => n - 1)}
                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center disabled:opacity-35"
                  >
                    <Minus className="h-4 w-4" strokeWidth={2.5} />
                  </button>
                  <span
                    aria-live="polite"
                    data-testid="hero-travellers-count"
                    className="text-base font-bold tabular-nums"
                  >
                    {travellers}
                  </span>
                  <button
                    type="button"
                    aria-label={copy.more}
                    disabled={travellers >= MAX_TRAVELLERS}
                    onClick={() => setTravellers((n) => n + 1)}
                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center disabled:opacity-35"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {span && (
            <div className="mt-7 sm:mt-9" aria-live="polite">
              <div
                aria-hidden="true"
                className="relative h-3 rounded-full bg-ivory/30"
              >
                <span
                  className="absolute inset-y-0 rounded-full bg-terracotta transition-[left,width] duration-700 ease-out"
                  style={{
                    left: `${span.left}%`,
                    width: twoDays ? `${100 - span.left}%` : `${span.width}%`,
                  }}
                />
              </div>
              <div className="mt-3 flex flex-col gap-1 text-[15px] font-semibold sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                <p>
                  <span className="tabular-nums">
                    {span.out} – {span.back}
                    {twoDays && " (+1)"}
                  </span>
                  <span className="mx-2 opacity-60" aria-hidden="true">
                    /
                  </span>
                  <span className="font-medium">{copy.forExample}: </span>
                  <LocaleLink
                    href={`/tours/${example.view.slug}`}
                    className="underline decoration-ivory/50 underline-offset-4 hover:decoration-ivory"
                  >
                    {example.view.title}
                  </LocaleLink>
                  <span className="font-medium">
                    {", "}
                    {price === null
                      ? copy.onRequest
                      : `${copy.from} ${formatPriceEur(price, locale)} ${messages.terminology.perPerson}`}
                  </span>
                </p>
                {!twoDays && (
                  <p className="hidden shrink-0 md:block">{copy.afternoon}</p>
                )}
              </div>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
