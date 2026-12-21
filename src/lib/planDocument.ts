import type { ActiveLocale } from "@/config/locales";
import { getDepartureHubMeta } from "@/config/navigation";
import { formatClock } from "@/lib/dayline";
import { departureReturnText } from "@/lib/pickupTime";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import {
  formatAdultsCount,
  formatChildrenCount,
  formatDateLocalized,
  formatPriceEur,
} from "@/lib/i18n/formatting";
import { fill } from "@/lib/i18n/pages";
import { getTripBuilderCopy } from "@/lib/i18n/tripBuilderCopy";
import { findListedHotelByName, hasPickupSchedule, plannedPickupText } from "@/lib/hotelPickup";
import { pickLocalized } from "@/lib/i18n/catalog";
import { getPackagesCopy } from "@/lib/i18n/packages";
import { getPackage, unitPrice } from "@/lib/packages";
import { getPlaceIds } from "@/lib/recommend";
import { daysBetween, type TripPlan } from "@/lib/tripPlan";
import { addDaysToIsoDate } from "@/lib/utils";
import type { DepartureHubSlug, Tour } from "@/types/domain";

export interface PlanDocument {
  title: string;
  name: string;
  meta: { label: string; value: string }[];
  days: {
    label: string;
    date: string;
    entries: { title: string; detail: string }[];
  }[];
  prices: { title: string; amount: string }[];
  total: { label: string; amount: string; note?: string } | null;
  notesTitle: string;
  notes: string[];
  notices: string[];
  pricesTitle: string;
  made: string;
  pageLabel: string;
}

/**
 * Everything the text summary and the PDF say, in one place and one language.
 * It never calls a price final or a day booked, because neither is true here.
 */
export function createPlanDocument({
  plan,
  name,
  tours,
  placeNames,
  pickupName,
  locale,
  today,
  packageDiscount = 0,
}: {
  plan: TripPlan;
  name: string;
  tours: readonly Tour[];
  placeNames: Readonly<Record<string, string>>;
  pickupName?: string;
  locale: ActiveLocale;
  today: string;
  /** Euros off per adult, as the planner worked it out; 0 when the package does not qualify. */
  packageDiscount?: number;
}): PlanDocument {
  const copy = getDiscoverCopy(locale).doc;
  const setup = getTripBuilderCopy(locale).setup;
  const bySlug = new Map(tours.map((tour) => [tour.slug, tour]));
  const cityName = (slug: DepartureHubSlug) =>
    getDepartureHubMeta(slug, locale)?.name ?? slug;

  const trips = plan.trips.flatMap((trip) => {
    const tour = bySlug.get(trip.slug);
    if (!tour) return [];
    const option =
      tour.departureOptions.find((opt) => opt.citySlug === trip.city && opt.isAvailable) ??
      tour.departureOptions.find((opt) => opt.isAvailable) ??
      tour.departureOptions[0];
    // The planner's own price per adult, with the option chosen.
    const unit = unitPrice(tour, trip.city, plan.tier, trip.option);
    const amount = unit ? (unit.base + unit.supplement) * plan.adults : null;
    return [{ trip, tour, option, amount }];
  });

  // A plan can hold something just outside its dates, so count from both ends.
  const dates = new Set<string>();
  for (let i = 0; i <= daysBetween(plan.start, plan.end); i += 1) {
    dates.add(addDaysToIsoDate(plan.start, i) ?? plan.start);
  }
  for (const { trip, tour } of trips) {
    for (let i = 0; i < tour.durationDays; i += 1) {
      dates.add(addDaysToIsoDate(trip.date, i) ?? trip.date);
    }
  }
  for (const place of plan.places) dates.add(place.date);

  const days = [...dates].sort().map((date, i) => {
    const entries = trips.flatMap(({ trip, tour, option }) => {
      const tourDay = daysBetween(trip.date, date) + 1;
      if (tourDay < 1 || tourDay > tour.durationDays) return [];
      if (tourDay > 1) {
        return [{ title: tour.title, detail: copy.nextDay }];
      }
      const times = option
        ? !option.schedule.departureTime
          ? `${cityName(trip.city)}, ${departureReturnText(undefined, undefined, locale)}`
          : `${cityName(trip.city)} ${formatClock(option.schedule.departureTime)}, ${copy.back} ${formatClock(option.schedule.returnTime)}${tour.durationDays > 1 ? ` (+${tour.durationDays - 1})` : ""}`
        : cityName(trip.city);
      const hotel = findListedHotelByName(trip.city, plan.hotel);
      const pickup =
        hotel && hasPickupSchedule(trip.slug, trip.city)
          ? plannedPickupText(locale, trip.slug, trip.city, hotel.id)
          : "";
      const stops = getPlaceIds(tour)
        .flatMap((id) => placeNames[id] ?? [])
        .join(", ");
      return [
        { title: tour.title, detail: [times, pickup, stops].filter(Boolean).join(". ") },
      ];
    });
    for (const place of plan.places) {
      if (place.date === date && placeNames[place.id]) {
        entries.push({ title: placeNames[place.id], detail: copy.visit });
      }
    }
    if (entries.length === 0) {
      entries.push({
        title: plan.freeDates.includes(date) ? copy.free : copy.atHotel,
        detail: "",
      });
    }
    return {
      label: fill(copy.day, { day: i + 1 }),
      date: formatDateLocalized(date, locale),
      entries,
    };
  });

  const priced = trips.flatMap(({ amount }) => amount ?? []);
  const pkg = packageDiscount > 0 && plan.package ? getPackage(plan.package) : undefined;
  const discount = pkg ? packageDiscount * plan.adults : 0;
  const party = [formatAdultsCount(plan.adults, locale)];
  if (plan.children > 0) {
    party.push(formatChildrenCount(plan.children, locale));
  }

  return {
    title: copy.title,
    name,
    meta: [
      {
        label: copy.dates,
        value: `${formatDateLocalized(plan.start, locale)} – ${formatDateLocalized(plan.end, locale)}`,
      },
      {
        label: copy.from,
        value: [cityName(plan.city), pickupName].filter(Boolean).join(", "),
      },
      { label: copy.party, value: party.join(", ") },
      {
        label: copy.option,
        value: plan.tier === "vip" ? setup.tierVip : setup.tierStandard,
      },
      ...(plan.hotel ? [{ label: copy.hotel, value: plan.hotel }] : []),
    ],
    days,
    pricesTitle: copy.estimate,
    prices: [
      ...trips.map(({ tour, amount }) => ({
        title: tour.title,
        amount: amount === null ? copy.onRequest : formatPriceEur(amount, locale),
      })),
      ...(pkg
        ? [
            {
              title: `${getPackagesCopy(locale).discount}: ${pickLocalized(pkg.title, locale)}`,
              amount: `-${formatPriceEur(discount, locale)}`,
            },
          ]
        : []),
    ],
    total:
      priced.length > 0
        ? {
            label: copy.estimateTotal,
            amount: formatPriceEur(
              priced.reduce((sum, amount) => sum + amount, 0) - discount,
              locale,
            ),
            note:
              [
                priced.length < trips.length ? copy.partial : null,
                plan.children > 0 ? copy.childRates : null,
                pkg?.status === "proposed" ? getPackagesCopy(locale).planNote : null,
              ]
                .filter(Boolean)
                .join(" ") || undefined,
          }
        : null,
    notesTitle: copy.know,
    notes: [
      ...new Set(trips.flatMap(({ tour }) => tour.goodToKnow.slice(0, 3))),
    ].slice(0, 10),
    notices: [copy.demo, copy.confirm],
    made: fill(copy.made, { date: formatDateLocalized(today, locale) }),
    pageLabel: copy.page,
  };
}

/** Plain text that reads well in a message or a note. */
export function planToText(doc: PlanDocument): string {
  const lines = [
    `${doc.title}: ${doc.name}`,
    ...doc.meta.map(({ label, value }) => `${label}: ${value}`),
    "",
    ...doc.days.flatMap((day) => [
      `${day.label}, ${day.date}`,
      ...day.entries.map(
        ({ title, detail }) => `- ${title}${detail ? ` (${detail})` : ""}`,
      ),
    ]),
  ];
  if (doc.prices.length > 0) {
    lines.push(
      "",
      doc.pricesTitle,
      ...doc.prices.map(({ title, amount }) => `- ${title}: ${amount}`),
    );
  }
  if (doc.total) {
    lines.push(`${doc.total.label}: ${doc.total.amount}`);
    if (doc.total.note) lines.push(doc.total.note);
  }
  return [...lines, "", ...doc.notices].join("\n");
}
