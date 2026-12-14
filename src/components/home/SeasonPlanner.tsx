"use client";

import Image from "next/image";
import { useState } from "react";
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
import { getChildUnitPrice, getStartingPriceForTour } from "@/lib/pricing";
import { countSeasonLimits, pickForSeason } from "@/lib/seasonPicks";
import { useToday } from "@/lib/useToday";
import { cn } from "@/lib/utils";
import { SEASONS, type Season, type Tour } from "@/types/domain";

/** Five times of year: the weather, what suits it, and what to leave out. */
export function SeasonPlanner({ tours }: { tours: Tour[] }) {
  const { locale, messages } = useLocale();
  const site = getSiteCopy(locale);
  const copy = site.seasons;
  const { preferredDepartureCity: city } = useTravelPreferences();
  const today = useToday();
  const [chosen, setChosen] = useState<Season | null>(null);

  const now = today
    ? getRecommendedSeasonsForMonth(Number(today.slice(5, 7)))[0]
    : null;
  const season = chosen ?? now ?? "spring";
  const guide = copy.guide[season];
  const picks = pickForSeason(tours, season, city);
  const limits = countSeasonLimits(tours, season, city);
  const cityName = getDepartureHubMeta(city, locale)?.name ?? city;

  return (
    <section
      data-testid="season-planner"
      className="page-shell pb-4 pt-16 sm:pt-24"
    >
      <div className="grid gap-x-12 gap-y-5 lg:grid-cols-[1.5fr_1fr] lg:items-end">
        <h2 className="type-display-section">
          <SplitTitle parts={copy.title} />
        </h2>
        <p className="max-w-md text-lg leading-relaxed text-slate">
          {copy.body}
        </p>
      </div>

      <div
        role="group"
        aria-label={copy.group}
        className="mt-8 flex flex-wrap gap-2"
      >
        {SEASONS.map((value) => (
          <button
            key={value}
            type="button"
            data-testid={`season-tab-${value}`}
            aria-pressed={season === value}
            onClick={() => setChosen(value)}
            className={cn(
              "min-h-12 cursor-pointer rounded-full border px-5 text-[17px] font-bold tracking-[-0.02em] transition-colors",
              season === value
                ? "border-petrol bg-petrol text-ivory"
                : "border-ink/25 hover:border-ink",
            )}
          >
            {getSeasonShortLabel(value, locale)}
            {now === value && (
              <span className="ml-2 text-sm font-medium opacity-80">
                {copy.now}
              </span>
            )}
          </button>
        ))}
      </div>

      <div
        data-testid="season-guide"
        className="mt-4 grid gap-x-12 gap-y-6 rounded-[1.75rem] bg-sand/55 p-6 sm:p-8 lg:grid-cols-[1.5fr_1fr] lg:items-center"
      >
        <div>
          <h3 className="text-[clamp(1.5rem,2.6vw,2.2rem)] leading-[1.05]">
            {guide.title}
          </h3>
          <p className="mt-3 max-w-2xl text-[17px] leading-relaxed">
            {guide.body}
          </p>
          {limits.heat > 0 && season.includes("summer") && (
            <p className="mt-3 max-w-2xl font-semibold text-accent">
              {fill(copy.heat, { count: limits.heat })}
            </p>
          )}
          {limits.resting > 0 && (
            <p className="mt-3 max-w-2xl text-slate">
              {fill(copy.resting, { count: limits.resting, city: cityName })}
            </p>
          )}
        </div>
        <div>
          <dl className="grid grid-cols-3 gap-4">
            {(["coast", "sea", "south"] as const).map((key) => (
              <div key={key} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-[13px] leading-tight">{copy[key]}</dt>
                <dd className="whitespace-nowrap text-[clamp(1.3rem,2.1vw,1.9rem)] font-extrabold leading-none tracking-[-0.05em] tabular-nums">
                  {guide[key]}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[13px] text-slate">{copy.typical}</p>
        </div>
      </div>

      {picks.length === 0 ? (
        <p className="py-12 text-lg text-slate">{copy.none}</p>
      ) : (
        <ul className="rail-bleed rail-grid-sm mt-6 flex snap-x gap-3.5 overflow-x-auto sm:grid sm:grid-cols-2 sm:gap-x-5 sm:gap-y-9 sm:overflow-visible lg:grid-cols-4">
          {picks.map((tour) => {
            const price = getStartingPriceForTour(tour, city, locale);
            const schedule = tour.departureOptions.find(
              (o) => o.citySlug === city,
            )?.schedule;
            const cover = tour.images[0];
            return (
              <li
                key={tour.slug}
                data-testid="season-pick"
                className="max-sm:w-[74vw] max-sm:shrink-0 max-sm:snap-start"
              >
                <LocaleLink
                  href={`/tours/${tour.slug}`}
                  className="group flex h-full flex-col"
                >
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-linen lg:aspect-[4/5]">
                    <Image
                      src={cover.src}
                      alt=""
                      fill
                      sizes="(max-width: 639px) 74vw, (max-width: 1023px) 50vw, 25vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </span>
                  <span className="mb-4 mt-4 block text-xl font-extrabold leading-[1.1] tracking-[-0.035em] transition-colors group-hover:text-accent">
                    {tour.title}
                  </span>
                  <span className="mt-auto block">
                    {schedule && (
                      <DayLine
                        departure={schedule.departureTime}
                        back={schedule.returnTime}
                        days={tour.durationDays}
                        locale={locale}
                      />
                    )}
                    <span className="mt-2 block font-extrabold">
                      {price.amount === null ? (
                        messages.terminology.priceOnRequest
                      ) : (
                        <>
                          {site.demo.rates} · {site.hero.from} {formatPriceEur(price.amount, locale)}
                          <span className="ml-2 text-sm font-medium text-slate">
                            {messages.tourCard.childFrom}{" "}
                            {formatPriceEur(
                              getChildUnitPrice(price.amount),
                              locale,
                            )}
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

      <LocaleLink
        href={`/tours?city=${city}&season=${season}`}
        data-testid="season-all"
        className={buttonVariants({ variant: "petrol", size: "lg", className: "mt-9 max-sm:w-full" })}
      >
        {copy.all} <ArrowRight className="h-5 w-5" />
      </LocaleLink>
    </section>
  );
}
