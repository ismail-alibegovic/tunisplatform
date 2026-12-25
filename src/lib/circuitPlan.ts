import type { ActiveLocale } from "@/config/locales";
import { getCircuitPlanCopy } from "@/lib/i18n/circuitPlan";
import { fill } from "@/lib/i18n/pages";
import { inclusionsFor, type PackageTier } from "@/lib/inclusions";
import type { Photo } from "@/lib/photos";
import {
  GUIDE_LANGUAGES,
  type AccommodationStatus,
  type AccommodationType,
  type CircuitEndpoint,
  type DepartureHubSlug,
  type GuideLanguage,
  type LocalizedText,
  type Meal,
  type MealStatus,
  type RoomType,
  type Tour,
} from "@/types/domain";
import { pickLocalized } from "@/lib/i18n/catalog";

export interface PlanStay {
  id: string;
  type: AccommodationType;
  place: string;
  category: string;
  vipCategory: string | null;
  name: string | null;
  status: AccommodationStatus;
  description: string;
  roomTypes: RoomType[];
  nights: number[];
  photo: Photo | null;
  photoIllustrative: boolean;
  guestOwn: boolean;
}

export interface PlanDay {
  day: number;
  title: string;
  summary: string;
  meals: Record<Meal, MealStatus>;
  stayId: string | null;
  leisure: boolean;
}

/** Everything a circuit page needs about nights, meals and options, in one language. */
export interface CircuitPlanView {
  /** False when the plan was worked out from the stops: meals and stays then await the operator. */
  explicit: boolean;
  nights: number;
  arrival: CircuitEndpoint[];
  departure: CircuitEndpoint[];
  endpointNote: string;
  days: PlanDay[];
  stays: PlanStay[];
  tiers: { label: string; standard: string; vip: string }[];
  guideLanguages: GuideLanguage[];
  groupSize: { min: number; max: number };
  family: { level: "all-ages" | "older-children" | "adults"; note: string };
  pricing: { singleSupplement: number | null; childRule: string; occupancy: string };
  beachNights: { min: number; max: number } | null;
  importantInfo: string[];
  sources: { label: string; url: string; productIds: string[] }[];
}

// A circuit runs from arrival to departure, so the airports come first.
const MAINLAND_ENDPOINTS: CircuitEndpoint[] = ["monastir-airport", "enfidha-airport", "tunis-airport", "hotel"];
const DJERBA_ENDPOINTS: CircuitEndpoint[] = ["djerba-airport", "hotel"];

const NEAREST_AIRPORT: Record<DepartureHubSlug, CircuitEndpoint> = {
  monastir: "monastir-airport",
  mahdia: "monastir-airport",
  sousse: "monastir-airport",
  "port-el-kantaoui": "monastir-airport",
  hammamet: "enfidha-airport",
  tunis: "tunis-airport",
  djerba: "djerba-airport",
};

/** Where a circuit starts or ends until the guest says otherwise: the airport by the chosen town. */
export function defaultEndpoint(points: readonly CircuitEndpoint[], city: DepartureHubSlug): CircuitEndpoint {
  const nearest = NEAREST_AIRPORT[city];
  return points.includes(nearest) ? nearest : points[0];
}

const LANGUAGE_NAMES: Record<string, GuideLanguage> = {
  english: "en",
  polish: "pl",
  french: "fr",
  german: "de",
  italian: "it",
  bosnian: "bs",
  serbian: "sr",
  angielski: "en",
  polski: "pl",
  francuski: "fr",
  niemiecki: "de",
  włoski: "it",
};

const CAMP = /camp|bivouac|erg|dunes|obóz|biwak|wydm/i;

export type Rooms = { double: number; twin: number; single: number; triple: number };
const ROOM_BEDS: Record<keyof Rooms, number> = { double: 2, twin: 2, single: 1, triple: 3 };

/** Enough rooms for the party: doubles first, a single for an odd adult. */
export function defaultRooms(adults: number, children: number): Rooms {
  const people = adults + children;
  return { double: Math.floor(people / 2), twin: 0, single: people % 2, triple: 0 };
}

export function countBeds(rooms: Rooms): number {
  return (Object.keys(rooms) as (keyof Rooms)[]).reduce(
    (sum, key) => sum + rooms[key] * ROOM_BEDS[key],
    0,
  );
}

/** Lists night numbers the short way: 1, 2-3, 5. */
export function formatNights(nights: number[]): string {
  const sorted = [...nights].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i += 1) {
    let j = i;
    while (sorted[j + 1] === sorted[j] + 1) j += 1;
    parts.push(j > i ? `${sorted[i]}–${sorted[j]}` : String(sorted[i]));
    i = j;
  }
  return parts.join(", ");
}

/** The longest circuit plus beach nights still fits the 14-day maximum. */
export function maxBeachNights(days: number): number {
  return Math.max(0, 14 - days);
}

export function getCircuitPlan(
  tour: Tour,
  locale: ActiveLocale,
  photo: (id: string) => Photo | null = () => null,
): CircuitPlanView {
  const t = (text: LocalizedText) => pickLocalized(text, locale);
  const copy = getCircuitPlanCopy(locale);
  const plan = tour.circuit;
  const variants = tour.departureOptions.flatMap((o) => o.variants);
  const groupSize = {
    min: Math.min(...variants.map((v) => v.priceRule.minParticipants)),
    max: Math.max(...variants.map((v) => v.priceRule.maxParticipants)),
  };

  if (plan) {
    const stays = plan.accommodations.map((stay) => ({
      id: stay.id,
      type: stay.type,
      place: t(stay.place),
      category: t(stay.category),
      vipCategory: stay.vipCategory ? t(stay.vipCategory) : null,
      name: stay.status === "operator-confirmed" ? stay.name : null,
      status: stay.status,
      description: t(stay.description),
      roomTypes: stay.roomTypes,
      nights: plan.days
        .filter((day) => day.accommodationId === stay.id)
        .map((day) => day.day),
      photo: stay.imageId ? photo(stay.imageId) : null,
      photoIllustrative: stay.imageIllustrative,
      guestOwn: stay.guestOwn,
    }));
    return {
      explicit: true,
      nights: plan.nights,
      arrival: plan.arrival,
      departure: plan.departure,
      endpointNote: t(plan.endpointNote),
      days: plan.days.map((day) => ({
        day: day.day,
        title: t(day.title),
        summary: t(day.summary),
        meals: day.meals,
        stayId: day.accommodationId,
        leisure: day.leisure,
      })),
      stays,
      tiers: plan.tierComparison.map((row) => ({
        label: t(row.label),
        standard: t(row.standard),
        vip: t(row.vip),
      })),
      guideLanguages: plan.guideLanguages,
      groupSize: plan.groupSize,
      family: { level: plan.familySuitability.level, note: t(plan.familySuitability.note) },
      pricing: {
        singleSupplement: plan.pricing.singleSupplement,
        childRule: t(plan.pricing.childRule),
        occupancy: t(plan.pricing.occupancy),
      },
      beachNights: plan.beachNights
        ? { min: plan.beachNights.min, max: Math.min(plan.beachNights.max, maxBeachNights(tour.durationDays)) }
        : null,
      importantInfo: plan.importantInfo.map(t),
      sources: plan.sources,
    };
  }

  // No plan written yet: read nights from the stops and leave meals open.
  const stops = [...tour.checkpoints].sort((a, b) => a.order - b.order);
  const stays: PlanStay[] = [];
  const days: PlanDay[] = [];
  for (let day = 1; day <= tour.durationDays; day += 1) {
    const onDay = stops.filter((stop) => stop.day === day);
    const night = onDay.find((stop) => stop.type === "overnight");
    let stayId: string | null = null;
    if (night) {
      const type: AccommodationType = CAMP.test(`${night.title} ${night.locationName} ${night.imageId ?? ""}`)
        ? "desert-camp"
        : "hotel";
      const key = `${type}:${night.locationName}`;
      let stay = stays.find((s) => s.id === key);
      if (!stay) {
        stay = {
          id: key,
          type,
          place: night.locationName,
          category: type === "desert-camp" ? copy.derived.campCategory : copy.derived.category,
          vipCategory: null,
          name: null,
          status: "illustrative",
          description: "",
          roomTypes: type === "desert-camp" ? ["double", "twin"] : ["single", "double", "twin", "triple"],
          nights: [],
          photo: night.imageId ? photo(night.imageId) : null,
          photoIllustrative: true,
          guestOwn: false,
        };
        stays.push(stay);
      }
      stay.nights.push(day);
      stayId = key;
    }
    const places = [
      ...new Set(
        onDay
          .filter((stop) => stop.type === "attraction" || stop.type === "transit")
          .map((stop) => stop.title),
      ),
    ];
    days.push({
      day,
      // A day the listing gives no stop for: the guide plans it with the guests.
      title: places.join(" · ") || night?.title || onDay[0]?.title || copy.derived.dayWithGuide,
      summary: onDay.find((stop) => stop.type === "attraction")?.summary ?? night?.summary ?? "",
      meals: { breakfast: "to-confirm", lunch: "to-confirm", dinner: "to-confirm" },
      stayId,
      leisure: false,
    });
  }
  for (const stay of stays) {
    const label = stay.nights.length > 1 ? copy.nightsLabelMany : copy.nightsLabel;
    stay.description = fill(copy.derived.stayDescription, {
      nights: fill(label, { list: formatNights(stay.nights) }),
    });
  }
  const languages = [
    ...new Set(
      tour.languages.flatMap((name) => {
        const code = LANGUAGE_NAMES[name.trim().toLowerCase()];
        return code ? [code] : [];
      }),
    ),
  ].filter((code) => (GUIDE_LANGUAGES as readonly string[]).includes(code));
  const max = maxBeachNights(tour.durationDays);
  return {
    explicit: false,
    nights: tour.durationDays - 1,
    arrival: tour.primaryDepartureCity === "djerba" ? DJERBA_ENDPOINTS : MAINLAND_ENDPOINTS,
    departure: tour.primaryDepartureCity === "djerba" ? DJERBA_ENDPOINTS : MAINLAND_ENDPOINTS,
    endpointNote: copy.derived.endpointNote,
    days,
    stays,
    tiers: [],
    guideLanguages: languages.length > 0 ? languages : ["en"],
    groupSize,
    family: tour.familyFriendly && tour.difficulty !== "active"
      ? { level: "all-ages", note: copy.derived.family }
      : { level: "older-children", note: copy.derived.familyActive },
    pricing: {
      singleSupplement: null,
      childRule: copy.derived.childRule,
      occupancy: copy.derived.occupancy,
    },
    beachNights: max > 0 ? { min: 1, max: Math.min(max, 7) } : null,
    importantInfo: [],
    sources: [],
  };
}

/**
 * The day plan of one package. Lunch follows the package rule: Standard pays on
 * site, VIP has it on every touring day; days the programme marks as free, or
 * without lunch, stay without it.
 */
export function planForTier(
  plan: CircuitPlanView,
  slug: string,
  tier: PackageTier,
): CircuitPlanView {
  const rule = inclusionsFor(slug, tier).lunch;
  if (rule === "to-confirm") return plan;
  const included = rule === "included";
  const lunch = (day: PlanDay): MealStatus =>
    !included || day.leisure || day.meals.lunch === "not-included" ? "not-included" : "included";
  return {
    ...plan,
    days: plan.days.map((day) => ({ ...day, meals: { ...day.meals, lunch: lunch(day) } })),
  };
}
