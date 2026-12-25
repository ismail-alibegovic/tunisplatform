"use client";

import { quoteUnitLabel } from "@/lib/quotePrice";
import { circuitSeasonLabel } from "@/lib/i18n/formatting";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight, Check, TriangleAlert, X } from "lucide-react";
import {
  CircuitCard,
  type CircuitSummary,
} from "@/components/journeys/CircuitCard";
import {
  CircuitMobileBar,
  CircuitPanel,
  CircuitRequestSheet,
  GuideLogisticsNote,
  useCircuitBooking,
} from "@/components/journeys/CircuitBooking";
import { CircuitDays } from "@/components/journeys/CircuitDays";
import {
  EndpointsSection,
  ImportantSection,
  MealsSection,
  StaySection,
  TierTable,
} from "@/components/journeys/CircuitStay";
import { PhotoGallery } from "@/components/tour-detail/PhotoGallery";
import { planForTier, type CircuitPlanView } from "@/lib/circuitPlan";
import { inclusionLabel, inclusionsFor, tierOf, withInclusions } from "@/lib/inclusions";
import { InclusionList } from "@/components/ui/InclusionList";
import { VipBand } from "@/components/vip/VipBand";
import { getCircuitPlanCopy } from "@/lib/i18n/circuitPlan";
import { CompareButton } from "@/components/compare/CompareButton";
import { SaveButton } from "@/components/ui/SaveButton";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { Accordion } from "@/components/ui/Accordion";
import { buttonVariants } from "@/components/ui/Button";
import { Crumbs } from "@/components/ui/Crumbs";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { MonthStrip } from "@/components/ui/MonthStrip";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { useHistorySheet } from "@/lib/useHistorySheet";
import { useLocale } from "@/context/LocaleContext";
import { tx } from "@/lib/i18n/catalog";
import { getCircuitCover, isProposedJourney } from "@/lib/circuitView";
import type { FaqItem } from "@/lib/data";
import {
  formatDaysCount,
  formatNightsCount,
  formatPriceEur,
} from "@/lib/i18n/formatting";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { fill } from "@/lib/i18n/pages";
import { getCityItinerary, getMatchingRoad } from "@/lib/itinerary";
import type { Photo } from "@/lib/photos";
import type {
  DepartureCity,
  DepartureHubSlug,
  RoadRoute,
  Tour,
} from "@/types/domain";

const ALL_MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

export interface CircuitDetailProps {
  tour: Tour;
  plan: CircuitPlanView;
  roads: Partial<Record<DepartureHubSlug, RoadRoute>>;
  cities: DepartureCity[];
  photos: Record<string, Photo>;
  faqs: FaqItem[];
  others: CircuitSummary[];
  /** In the VIP section: `tour` then holds VIP packages only. */
  vip?: boolean;
}

export function CircuitDetail({
  tour,
  plan,
  roads,
  cities,
  photos,
  faqs,
  others,
  vip = false,
}: CircuitDetailProps) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale);
  const text = copy.detail;
  const planCopy = getCircuitPlanCopy(locale);
  const booking = useCircuitBooking(tour, plan);
  const { compareCircuitSlugs, isHydrated } = useTravelPreferences();
  const requestSheet = useHistorySheet("circuitRequest");
  const request = () => requestSheet.open();

  // The closing request button replaces the phone bar while it is in view.
  const closingRef = useRef<HTMLDivElement>(null);
  const [closingInView, setClosingInView] = useState(false);
  useEffect(() => {
    const node = closingRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) =>
      setClosingInView(entry.isIntersecting),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const { option } = booking;
  const tierPlan = planForTier(plan, tour.slug, booking.tier);
  const lists = withInclusions(tour, booking.tier, locale);
  const tierName = copy.tailor.tiers[booking.tier][0];
  // The panel's choices come along, so nothing has to be entered twice.
  const customiseHref = `/tailor-made?${new URLSearchParams({
    circuit: tour.slug,
    ...(booking.tier === "vip" ? { format: "vip" } : {}),
    ...(vip ? { vip: "1" } : {}),
    ...(/^\d{4}-\d{2}-\d{2}$/.test(booking.date) ? { date: booking.date } : {}),
    adults: String(booking.adults),
    children: String(booking.children),
  })}#request`;
  const city = cities.find((c) => c.slug === option.citySlug) ?? cities[0];
  const stops = getCityItinerary(tour, option, city);
  const road = getMatchingRoad(roads[option.citySlug], stops);
  const hero = getCircuitCover(tour);
  const proposed = isProposedJourney(tour);
  const paragraphs = (tour.editorialDescription ?? "")
    .split(/\n+/)
    .filter(Boolean);

  const facts = [
    [
      text.days,
      `${formatDaysCount(tour.durationDays, locale)}, ${formatNightsCount(plan.nights, locale)}`,
    ],
    [text.start, fill(text.startValue, { city: city.name })],
    ...(road
      ? [[text.road, fill(text.roadValue, { km: Math.round(road.km) })]]
      : []),
    [
      text.group,
      fill(text.groupValue, {
        count: booking.variant.priceRule.maxParticipants,
      }),
    ],
    [
      planCopy.facts.languages,
      `${plan.guideLanguages.map((code) => planCopy.languages[code]).join(", ")} (${tx(locale, "to be confirmed with the booking", "do potwierdzenia przy rezerwacji")})`,
    ],
    [planCopy.facts.family, planCopy.familyLevel[plan.family.level]],
  ];

  return (
    <>
      {vip && <VipBand slug={tour.slug} locale={locale} />}
      <header className="on-dark relative isolate overflow-hidden bg-petrol-deep text-ivory">
        <Image
          src={hero.src}
          alt={hero.alt}
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(4,42,48,0.5)_0%,rgba(4,42,48,0.08)_34%,rgba(4,42,48,0.9)_94%)]" />
        <div className="page-shell flex min-h-[23rem] flex-col justify-between pb-7 pt-5 sm:min-h-[min(34rem,68vh)] sm:pb-12 sm:pt-8">
          <div className="[&_*]:!text-ivory">
            <Crumbs
              locale={locale}
              items={[
                vip
                  ? { label: tierName, href: "/vip" }
                  : { label: text.crumb, href: "/circuits" },
              ]}
              current={formatDaysCount(tour.durationDays, locale)}
            />
          </div>
          <div className="lg:max-w-[calc(100%-26rem)]">
            <h1 className="text-[clamp(2rem,4.6vw,4.2rem)] leading-[0.98] tracking-[-0.05em]">
              {tour.title}
            </h1>
            <p className="mt-3 max-w-2xl font-medium leading-snug sm:mt-4 sm:text-lg sm:leading-relaxed">
              {tour.subtitle}
            </p>
          </div>
        </div>
      </header>

      <div className="page-shell grid gap-x-14 lg:grid-cols-[minmax(0,1fr)_23.5rem]">
        <div className="min-w-0">
          <dl
            data-testid="circuit-facts"
            className="grid grid-cols-2 gap-x-6 gap-y-3 border-b border-ink/15 py-4 text-[15px] sm:gap-y-4 sm:py-6 sm:text-base xl:grid-cols-4"
          >
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-[13px] text-slate">{label}</dt>
                <dd className="mt-0.5 font-bold leading-snug">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-ink/15 py-3">
            <SaveButton
              slug={tour.slug}
              itemType="circuit"
              itemTitle={tour.title}
              variant="outline"
              showLabel
            />
            {!vip && <CompareButton slug={tour.slug} title={tour.title} kind="circuits" />}
            {!vip && isHydrated && compareCircuitSlugs.length > 1 && (
              <LocaleLink
                href={`/compare?kind=circuits&circuits=${compareCircuitSlugs.join(",")}`}
                data-testid="circuit-compare-open"
                className="inline-flex min-h-11 items-center text-sm font-bold underline decoration-terracotta decoration-2 underline-offset-[5px]"
              >
                {fill(copy.compare.tray, { count: compareCircuitSlugs.length })}
              </LocaleLink>
            )}
          </div>

          <div
            data-testid="circuit-notice"
            data-proposed={proposed || undefined}
            className="mt-4 flex gap-3 rounded-[1.25rem] bg-sand/45 px-4 py-3 sm:mt-6 sm:px-5 sm:py-4"
          >
            <TriangleAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-accent"
              aria-hidden="true"
            />
            <p className="leading-snug">
              <strong className="block">
                {proposed ? text.proposedNoticeTitle : text.noticeTitle}
              </strong>
              <span className="text-[15px]">
                {proposed ? text.proposedNotice : text.notice}
              </span>
            </p>
          </div>

          <section data-testid="circuit-gallery" className="pt-6 md:pt-1 md:[&_.page-shell]:max-w-none md:[&_.page-shell]:px-0">
            <h2 className="sr-only">{planCopy.gallery.join(" ")}</h2>
            <PhotoGallery images={tour.images} tourTitle={tour.title} />
          </section>

          <section className="py-7">
            <h2 className="type-display-section">
              <SplitTitle parts={text.overview} />
            </h2>
            <div className="mt-4 max-w-2xl space-y-3 leading-relaxed sm:mt-6 sm:space-y-4">
              {paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <ul className="mt-4 grid gap-x-8 gap-y-2 sm:mt-6 sm:grid-cols-2 sm:gap-y-3">
              {tour.highlights.map((item) => (
                <li key={item} className="flex gap-3 font-semibold leading-snug">
                  <Check
                    className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                    strokeWidth={2.6}
                    aria-hidden="true"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section id="itinerary" className="scroll-mt-20 pb-8">
            <h2 className="type-display-section">
              <SplitTitle parts={text.itinerary} />
            </h2>
            <p className="mb-6 mt-3 text-slate">{text.itineraryBody}</p>
            <CircuitDays
              title={tour.title}
              days={tour.durationDays}
              stops={stops}
              road={road}
              city={city}
              photos={photos}
              plan={tierPlan}
            />
            <GuideLogisticsNote className="mt-6" />
          </section>

          <StaySection plan={plan} />
          <MealsSection plan={tierPlan} note={`${tierName}: ${inclusionLabel("lunch", inclusionsFor(tour.slug, booking.tier).lunch, locale)}`} />

          <section className="pb-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 className="type-display-section">
              <SplitTitle parts={text.includedTitle} />
            </h2>
            <p data-testid="included-for-tier" className="font-semibold text-petrol">
              {tierName}
            </p>
            </div>
            <div data-testid="circuit-included" className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {(
                [
                  [
                    text.included,
                    [
                      tx(locale, "Transfer from the airport or your hotel, and back at the end", "Transfer z lotniska lub hotelu i powrotny na koniec"),
                      ...lists.included,
                    ],
                    Check,
                    "text-olive",
                  ],
                  [text.excluded, lists.excluded, X, "text-accent"],
                ] as const
              ).map(([label, items, Icon, tone]) => (
                <div key={label}>
                  <h3 className="border-b border-ink/15 pb-2 text-lg">{label}</h3>
                  <ul className="mt-3 space-y-2.5">
                    {items.map((item) => (
                      <li key={item} className="flex gap-3 leading-snug">
                        <Icon
                          className={`mt-0.5 h-5 w-5 shrink-0 ${tone}`}
                          aria-hidden="true"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate">
              {text.unconfirmed}
            </p>
          </section>

          <section className="pb-8">
            <h2 className="type-display-section">
              <SplitTitle
                parts={
                  option.variants.length > 1
                    ? text.tiersTitle
                    : [tx(locale, "What this package includes", "Co zawiera ten pakiet")]
                }
              />
            </h2>
            <div className={`mt-4 grid gap-2 sm:mt-5 sm:gap-4 ${option.variants.length > 1 ? "grid-cols-2" : ""}`}>
              {option.variants.map((variant) => {
                const isVip = variant.tourType === "private";
                return (
                  <div
                    key={variant.id}
                    className={`rounded-[1.25rem] p-4 sm:rounded-[1.5rem] sm:p-6 ${isVip ? "on-dark bg-petrol text-ivory" : "bg-linen"}`}
                  >
                    <h3 className="text-xl">
                      {copy.tailor.tiers[isVip ? "vip" : "standard"][0]}
                    </h3>
                    <p className="mt-2 text-[1.9rem] sm:text-[2.4rem] font-extrabold leading-none tracking-[-0.06em] tabular-nums">
                      {variant.priceRule.adultPrice
                        ? formatPriceEur(variant.priceRule.adultPrice, locale)
                        : variant.priceRule.quotePrice ? formatPriceEur(variant.priceRule.quotePrice.amount, locale) : copy.booking.onRequest}
                    </p>
                    <p className={`mt-1 text-sm ${isVip ? "text-ivory/80" : "text-slate"}`}>
                      {variant.priceRule.quotePrice ? quoteUnitLabel(variant.priceRule.quotePrice, locale) : variant.priceRule.adultPrice ? copy.circuits.perPerson : ""}
                    </p>
                    <InclusionList
                      slug={tour.slug}
                      tier={isVip ? "vip" : "standard"}
                      locale={locale}
                      dark={isVip}
                      className="mt-3 max-sm:mt-2 max-sm:text-[13px]"
                    />
                    <p className="mt-2 text-[14px] leading-snug sm:mt-3 sm:text-base sm:leading-relaxed">{variant.description}</p>
                    <p className={`mt-2 text-[13px] leading-snug sm:text-[15px] ${isVip ? "text-ivory/80" : "text-slate"}`}>
                      {variant.vehicleLabel}
                    </p>
                  </div>
                );
              })}
            </div>
            <TierTable
              plan={plan}
              tiers={(["standard", "vip"] as const).filter((tier) =>
                option.variants.some(({ tourType }) => tierOf(tourType) === tier),
              )}
            />
          </section>

          <EndpointsSection plan={plan} />

          <section className="pb-8">
            <h2 className="type-display-section">
              <SplitTitle parts={text.seasonTitle} />
            </h2>
            <p
              data-testid="circuit-season-label"
              className="mt-4 inline-flex rounded-full bg-petrol px-4 py-1.5 text-sm font-bold text-ivory"
            >
              {circuitSeasonLabel(locale, tour.campNight)}
            </p>
            <div className="mt-4">
              <MonthStrip
                locale={locale}
                months={tour.operatingMonths ?? ALL_MONTHS}
                bestSeasons={tour.recommendedSeasons}
              />
            </div>
            {tour.seasonalNote && (
              <p className="mt-5 max-w-2xl leading-relaxed">{tour.seasonalNote}</p>
            )}
            {tour.weatherDependency.note && (
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-slate">
                {tour.weatherDependency.note}
              </p>
            )}
          </section>

          <ImportantSection plan={plan} goodToKnow={tour.goodToKnow}>
            <h3 className="mb-3 mt-6 text-xl">{text.knowTitle.join(" ")}</h3>
            <Accordion
              items={[
                ...faqs.map((faq, i) => ({
                  id: `faq-${i}`,
                  title: faq.question,
                  content: faq.answer,
                })),
                {
                  id: "cancellation",
                  title: text.cancellation,
                  content: tour.cancellationPolicy,
                },
              ]}
            />
          </ImportantSection>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 z-10 -mt-52 pb-10">
            <CircuitPanel booking={booking} onRequest={request} />
          </div>
        </aside>
      </div>

      <section className="bg-aqua py-8">
        <div
          ref={closingRef}
          className="page-shell grid gap-x-16 gap-y-6 lg:grid-cols-[1.4fr_1fr] lg:items-end"
        >
          <h2 className="type-display-section">
            <SplitTitle parts={text.yoursTitle} />
          </h2>
          <div>
            <p className="text-lg leading-relaxed">{text.yoursBody}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <LocaleLink
                href={customiseHref}
                data-testid="circuit-personalise"
                className={buttonVariants({ variant: "petrol", size: "lg" })}
              >
                {text.yoursCta}
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </LocaleLink>
              <button
                type="button"
                onClick={request}
                className={buttonVariants({ size: "lg" })}
              >
                {copy.booking.quote}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell py-8 sm:py-10">
        <h2 className="type-display-section mb-5">
          <SplitTitle parts={text.otherTitle} />
        </h2>
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((circuit) => (
            <li key={circuit.slug} className="min-w-0">
              <CircuitCard circuit={circuit} locale={locale} vip={vip} />
            </li>
          ))}
        </ul>
      </section>

      {!closingInView && (
        <CircuitMobileBar booking={booking} onRequest={request} />
      )}
      <CircuitRequestSheet
        booking={booking}
        isOpen={requestSheet.isOpen}
        onClose={requestSheet.close}
        vip={vip}
      />
    </>
  );
}
