"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { DayLine } from "@/components/ui/DayLine";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  getRecommendedSeasonsForMonth,
  getSeasonShortLabel,
} from "@/lib/availability";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { fill } from "@/lib/i18n/pages";
import { getSiteCopy } from "@/lib/i18n/site";
import { getStartingPriceForTour } from "@/lib/pricing";
import { getTourPath } from "@/lib/publicCatalogue";
import { countSeasonLimits } from "@/lib/seasonPicks";
import { getSeasonFocus, pickSeasonalTrips } from "@/lib/seasonalStrategy";
import { useToday } from "@/lib/useToday";
import { useTravelSeason } from "@/lib/useTravelSeason";
import { cn } from "@/lib/utils";
import { SEASONS, type Season, type Tour } from "@/types/domain";

/**
 * Five times of year: the weather, what suits it, and what to leave out.
 * Summer puts excursions from the hotel first; autumn and winter put circuits
 * first; spring mixes both. The season follows a tab someone picked, then the
 * dates of their holiday, then today.
 */
export function SeasonPlanner({
  tours,
  circuits,
  photos,
}: {
  tours: Tour[];
  circuits: Tour[];
  photos: Record<Season, { src: string; position?: string }>;
}) {
  const { locale, messages } = useLocale();
  const site = getSiteCopy(locale);
  const copy = site.seasons;
  const { preferredDepartureCity: city } = useTravelPreferences();
  const today = useToday();
  const { season, source, month, choose } = useTravelSeason();

  const now = today
    ? getRecommendedSeasonsForMonth(Number(today.slice(5, 7)))[0]
    : null;
  // The time of year it is now stands first, the rest follow as they come.
  const first = now ? SEASONS.indexOf(now) : 0;
  const fromNow = [...SEASONS.slice(first), ...SEASONS.slice(0, first)];
  const guide = copy.guide[season];
  const focus = getSeasonFocus(season, month);
  const picks = pickSeasonalTrips(tours, circuits, season, city, 4, month);
  const limits = countSeasonLimits(tours, season, city);
  const cityName = getDepartureHubMeta(city, locale)?.name ?? city;

  return (
    <section
      data-testid="season-planner"
      className="page-shell pb-4 pt-8 sm:pt-10"
    >
      <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[1.5fr_1fr] lg:items-end">
        <h2 className="type-display-section">
          <SplitTitle parts={copy.title} />
        </h2>
        <p className="max-w-md leading-snug text-slate max-sm:hidden">
          {copy.body}
        </p>
      </div>

      <p id="season-tabs-label" className="mt-4 font-semibold sm:mt-6">
        {copy.group}
      </p>
      <div
        role="group"
        aria-labelledby="season-tabs-label"
        className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
      >
        {fromNow.map((value) => (
          <button
            key={value}
            type="button"
            data-testid={`season-tab-${value}`}
            aria-pressed={season === value}
            onClick={() => choose(value)}
            className={cn(
              "min-h-11 cursor-pointer whitespace-nowrap rounded-full border px-3 text-base font-bold tracking-[-0.015em] transition-colors max-sm:first:col-span-2 sm:px-5",
              season === value
                ? "border-petrol bg-petrol text-ivory"
                : "border-ink/20 hover:border-petrol",
            )}
          >
            {getSeasonShortLabel(value, locale)}
            {source === "dates" && season === value ? (
              <span className="ml-2 text-sm font-medium opacity-80">
                {copy.yourDates}
              </span>
            ) : (
              now === value && (
                <span className="ml-2 text-sm font-medium opacity-80">
                  {copy.now}
                </span>
              )
            )}
          </button>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-x-10 gap-y-5 sm:mt-6 lg:grid-cols-[1.08fr_1fr] xl:gap-x-16">
        {/* The weather, written on the season itself */}
        <div
          data-testid="season-guide"
          className="on-dark relative isolate flex flex-col overflow-hidden rounded-[1.75rem] bg-petrol-deep px-6 pb-6 text-ivory sm:rounded-[2.25rem] sm:px-9 sm:pb-8 "
        >
          <div className="relative -z-10 -mx-6 -mb-7 min-h-[8.5rem] flex-1 sm:-mx-9 sm:-mb-10 sm:min-h-[13rem]">
            <Image
              key={season}
              src={photos[season].src}
              alt=""
              fill
              sizes="(max-width: 1023px) 100vw, 52vw"
              style={{ objectPosition: photos[season].position }}
              className="object-cover motion-safe:animate-[fade-in_500ms_ease-out]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(0deg,rgba(4,42,48,1)_0%,rgba(4,42,48,0.62)_16%,rgba(4,42,48,0)_42%)]"
            />
          </div>
          <h3 className="max-w-lg text-[clamp(1.4rem,2.2vw,2rem)] leading-[1.02]">
            {guide.title}
          </h3>
          <p className="mt-2 max-w-xl text-[15px] leading-snug sm:text-base">{guide.body}</p>
          <p
            data-testid="season-focus"
            className="mt-3 max-w-xl text-[15px] font-semibold text-ivory/90"
          >
            {copy.focus[focus]}
          </p>
          {limits.heat > 0 && season.includes("summer") && (
            <p className="mt-2 max-w-xl text-[15px] font-semibold text-accent">
              {fill(copy.heat, { count: limits.heat })}
            </p>
          )}
          {limits.resting > 0 && (
            <p className="mt-2 max-w-xl text-[15px] text-ivory/85 max-sm:hidden">
              {fill(copy.resting, { count: limits.resting, city: cityName })}
            </p>
          )}
          <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-ivory/30 sm:gap-4 pt-5">
            {(["coast", "sea", "south"] as const).map((key) => (
              <div key={key} className="flex flex-col-reverse justify-end">
                <dt className="mt-1.5 text-[13px] leading-tight text-ivory/85">{copy[key]}</dt>
                <dd className="whitespace-nowrap text-[clamp(1.1rem,5.6vw,1.4rem)] sm:text-[clamp(1.4rem,2.5vw,2.2rem)] font-extrabold leading-none tracking-[-0.05em] tabular-nums">
                  {guide[key]}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[13px] text-ivory/75">{copy.typical}</p>
        </div>

        <div className="flex flex-col">
          {picks.length === 0 ? (
            <p className="py-8 text-lg text-slate">{copy.none}</p>
          ) : (
            <ul className="flex flex-1 flex-col border-t border-ink/15">
              {picks.map((tour) => {
                const price = getStartingPriceForTour(tour, city, locale);
                const schedule = tour.departureOptions.find(
                  (o) => o.citySlug === city,
                )?.schedule;
                return (
                  <li
                    key={tour.slug}
                    data-testid="season-pick"
                    className="flex-1 border-b border-ink/15 max-sm:nth-[n+3]:hidden"
                  >
                    <LocaleLink
                      href={getTourPath(tour)}
                      className="group grid h-full grid-cols-[5.5rem_1fr] items-center gap-3.5 py-2.5 sm:grid-cols-[7.5rem_1fr] sm:gap-5"
                    >
                      <span className="relative block aspect-square overflow-hidden rounded-[1.1rem] bg-linen sm:aspect-[5/4]">
                        <Image
                          src={tour.images[0].src}
                          alt=""
                          fill
                          sizes="140px"
                          className="object-cover transition-transform duration-700 motion-safe:group-hover:scale-105"
                        />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[1.05rem] font-extrabold leading-[1.12] tracking-[-0.03em] transition-colors group-hover:text-accent sm:text-[1.2rem]">
                          {tour.title}
                        </span>
                        {schedule && (
                          <DayLine
                            className="mt-2"
                            departure={schedule.departureTime}
                            back={schedule.returnTime}
                            days={tour.durationDays}
                            locale={locale}
                            note={false}
                          />
                        )}
                        <span className="mt-1 block text-[15px] font-bold">
                          {price.amount === null ? (
                            messages.terminology.priceOnRequest
                          ) : (
                            <>
                              {site.hero.from} {formatPriceEur(price.amount, locale)}
                              <span className="ml-2 text-sm font-medium text-slate">
                                {messages.terminology.perPerson}
                              </span>
                            </>
                          )}
                        </span>
                      </span>
                    </LocaleLink>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            {focus === "journeys" ? (
              <>
                <LocaleLink
                  href={`/circuits?season=${season}#routes`}
                  data-testid="season-all"
                  className={buttonVariants({ variant: "petrol", size: "lg", className: "max-sm:w-full" })}
                >
                  {copy.allJourneys} <ArrowRight className="h-5 w-5" />
                </LocaleLink>
                <LocaleLink
                  href={`/tours?city=${city}&season=${season}`}
                  data-testid="season-other"
                  className="inline-flex min-h-11 items-center font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
                >
                  {copy.allDays}
                </LocaleLink>
              </>
            ) : (
              <>
                <LocaleLink
                  href={`/tours?city=${city}&season=${season}`}
                  data-testid="season-all"
                  className={buttonVariants({ variant: "petrol", size: "lg", className: "max-sm:w-full" })}
                >
                  {copy.all} <ArrowRight className="h-5 w-5" />
                </LocaleLink>
                {focus === "balanced" && (
                  <LocaleLink
                    href={`/circuits?season=${season}#routes`}
                    data-testid="season-other"
                    className="inline-flex min-h-11 items-center font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
                  >
                    {copy.allJourneys}
                  </LocaleLink>
                )}
              </>
            )}
            <p className="text-[13px] text-slate">
              {site.demo.times}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
