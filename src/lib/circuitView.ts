import { getTourQuotePrice } from "@/lib/supplierPricing";
import type { CircuitSummary } from "@/components/journeys/CircuitCard";
import { getTourPath } from "@/lib/publicCatalogue";
import { getCircuitPlan } from "@/lib/circuitPlan";
import type { Season, Tour } from "@/types/domain";

export const CIRCUIT_THEMES = [
  "sahara",
  "heritage",
  "berber",
  "starwars",
  "north",
  "coast",
  "rural",
  "grand",
  "trek",
] as const;
export type CircuitTheme = (typeof CIRCUIT_THEMES)[number];

const BERBER = ["chenini", "douiret", "toujane", "ksar-hadada", "ksar-ouled-soltane", "matmata", "takrouna"];
const HERITAGE = [
  "el-jem-amphitheatre", "dougga", "carthage-antonine-baths", "kairouan-great-mosque",
  "tunis-medina", "bardo-museum", "sousse-medina", "kerkouane", "sbeitla", "bulla-regia", "makthar",
];
const COAST = ["kerkouane", "kelibia-fort", "nabeul", "hammamet-medina", "sidi-bou-said", "tabarka"];
const RURAL = ["zriba-el-oulia", "zaghouan-water-temple", "takrouna", "toujane", "chenini", "douiret"];
const NORTH = ["tabarka", "bulla-regia", "el-kef", "kerkouane", "kelibia-fort", "dougga", "testour"];

/** Routes drafted for review that the operator has not yet agreed to run. */
export function isProposedJourney(tour: Pick<Tour, "confirmationStatus">): boolean {
  return tour.confirmationStatus === "sample-unconfirmed";
}

/** What a route is about, read from its own category and stops. */
export function getCircuitThemes(tour: Tour): CircuitTheme[] {
  const stops = new Set(tour.checkpoints.flatMap((c) => (c.attractionId ? [c.attractionId] : [])));
  const has = (ids: string[], min = 1) => ids.filter((id) => stops.has(id)).length >= min;
  const kinds = [tour.category, ...tour.secondaryCategories];
  const themes: CircuitTheme[] = [];
  if (kinds.includes("sahara-desert")) themes.push("sahara");
  if (has(HERITAGE, 2)) themes.push("heritage");
  if (has(BERBER, 2)) themes.push("berber");
  if (stops.has("ong-jemel") || /star-wars/.test(tour.slug)) themes.push("starwars");
  if (has(NORTH, 2)) themes.push("north");
  if (has(COAST, 2) || (kinds.includes("mediterranean-coastal") && tour.circuit)) themes.push("coast");
  if (has(RURAL, 2) || tour.circuit?.accommodations.some((a) => a.type === "rural-guesthouse")) themes.push("rural");
  if (tour.durationDays >= 9) themes.push("grand");
  if (/camel|trek/.test(tour.slug)) themes.push("trek");
  return themes;
}

/** Brighter covers than the first record photo, from the route's own pictures. */
const COVERS: Record<string, string> = {
  "five-day-authentic-tunisia-zaghouan-carthage-cap-bon": "zriba-village-above",
  "eight-day-coast-and-oasis-from-your-hotel": "chebika-mountain-oasis",
  "eleven-day-classic-grand-tour-cap-bon-zaghouan": "zaghouan-temple-nymphaeum",
  "five-day-star-wars-unesco-grand-tunisia-circuit": "tataouine-ksar-ouled-soltane",
  "seven-day-north-to-south-grand-circuit": "sidi-bou-said-rooftops",
  "three-day-grand-sahara-tozeur-oases-circuit": "chott-el-jerid-salt-lake",
  "three-day-sahara-camel-bivouac-trek": "douz-desert-gateway",
  "eight-day-deep-south-ksour-and-oases": "ksar-hadada",
  "ten-day-grand-tour-of-tunisia": "tamerza-canyon",
};

export function getCircuitCover(tour: Tour): Tour["images"][number] {
  return (
    tour.images.find(({ id }) => id === COVERS[tour.slug]) ??
    tour.images.find(({ isPrimary }) => isPrimary) ??
    tour.images[0]
  );
}

/**
 * The name before the colon: "8-Day Roman North-West: Bizerte, Dougga & Sbeitla"
 * becomes "8-Day Roman North-West". The places after the colon are already
 * shown as the route line.
 */
export function getShortCircuitTitle(title: string): string {
  const head = title.split(":")[0].trim();
  return head.length > 0 ? head : title;
}

/** The one thing that sets a route apart: its first highlight, without a day prefix. */
export function getCircuitSignature(tour: Pick<Tour, "highlights">): string {
  const first = tour.highlights[0] ?? "";
  return first.replace(/^(day|dzień)\s*\d+\s*[:–-]\s*/i, "").trim();
}

/** The lowest adult price for one tier across the six towns. */
function lowest(tour: Tour, tourType: "group" | "private"): number | null {
  const prices = tour.departureOptions
    .filter((option) => option.isAvailable)
    .flatMap((option) => option.variants)
    .filter((variant) => variant.tourType === tourType)
    .flatMap(({ priceRule }) =>
      priceRule.basis !== "on-request" && priceRule.adultPrice
        ? [priceRule.adultPrice]
        : [],
    );
  return prices.length > 0 ? Math.min(...prices) : null;
}

export function toCircuitSummary(tour: Tour): CircuitSummary {
  const photo = getCircuitCover(tour);
  // Facts only, so the language does not matter here.
  const plan = getCircuitPlan(tour, "en");
  return {
    slug: tour.slug,
    path: getTourPath(tour),
    title: tour.title,
    shortTitle: getShortCircuitTitle(tour.title),
    subtitle: tour.subtitle,
    days: tour.durationDays,
    nights: plan.nights,
    signature: getCircuitSignature(tour),
    route: tour.destinationRegion,
    standard: lowest(tour, "group"),
    vip: lowest(tour, "private"),
    quotePrice: getTourQuotePrice(tour),
    photo: { src: photo.src, alt: photo.alt },
    recommendedSeasons: tour.recommendedSeasons as Season[],
    operatingMonths: tour.operatingMonths ?? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    campNight: tour.campNight ?? false,
    themes: getCircuitThemes(tour),
    hasStandard: tour.tourTypes.includes("group"),
    hasVip: tour.tourTypes.includes("private"),
    proposed: isProposedJourney(tour),
    starts: [
      ...tour.departureOptions.filter((o) => o.isAvailable).map((o) => o.citySlug),
      ...plan.arrival.filter((point) => point !== "hotel"),
    ],
    stays: [
      ...new Set(
        plan.stays.map((stay) =>
          stay.type === "desert-camp"
            ? ("camp" as const)
            : stay.type === "rural-guesthouse" || stay.type === "traditional-house"
              ? ("guesthouse" as const)
              : ("hotel" as const),
        ),
      ),
    ],
    beach: plan.beachNights !== null,
    vipStays: plan.stays.some((stay) => stay.vipCategory !== null),
  };
}
