import { z } from "zod";
import plPackages from "../../data/i18n/pl/packages.pl.json";
import rawPackages from "../../data/packages.json";
import { getChildUnitPrice, partyTotal } from "@/lib/pricing";
import {
  DEPARTURE_HUB_SLUGS,
  type DepartureHubSlug,
  type Tour,
  type TourVariant,
  type VariantOption,
} from "@/types/domain";

/**
 * Excursion packages: several excursions booked together for less. Prices are
 * never stored here; they are summed from the current catalogue, so a price
 * change reaches every package. The discount is a proposal until the operator
 * approves it.
 */
const Localized = z.object({ en: z.string().min(1), pl: z.string().min(1) });
export const PackageDiscountSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("percent"), value: z.number().positive().max(30) }),
  /** Euros off per person. */
  z.object({ type: z.literal("fixed"), amount: z.number().positive() }),
]);
export type PackageDiscount = z.infer<typeof PackageDiscountSchema>;

/**
 * Smallest party the package price applies to. "proposed" is a demo value
 * shown with its status until the operator confirms it; null means the
 * minimum is still to be set, so the package is quoted on request. Only
 * adults count towards it until the operator says how children count.
 */
export const PackageMinimumSchema = z
  .object({
    value: z.number().int().min(1).max(30),
    status: z.enum(["proposed", "operator-confirmed"]),
  })
  .nullable();
export type PackageMinimum = z.infer<typeof PackageMinimumSchema>;

export const ExcursionPackageSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  image: z.string().min(1),
  tours: z.array(z.string().min(1)).min(2),
  discount: PackageDiscountSchema,
  status: z.enum(["proposed", "operator-confirmed"]),
  minGuests: PackageMinimumSchema,
  title: Localized,
  summary: Localized,
  /** Taken out of the public offer, e.g. when one of its excursions was removed. */
  withdrawn: z.object({ since: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), reason: z.string().min(1) }).optional(),
});
export type ExcursionPackage = z.infer<typeof ExcursionPackageSchema>;

export const ALL_PACKAGES: ExcursionPackage[] = z
  .array(ExcursionPackageSchema)
  .parse(
    // Polish lives in its own file, so the Polish translator can edit it (docs/POLISH-TRANSLATION-WORKFLOW.md).
    rawPackages.map((pkg) => {
      const pl = (plPackages as Record<string, { title: string; summary: string } | undefined>)[pkg.slug];
      return { ...pkg, title: { ...pkg.title, pl: pl?.title }, summary: { ...pkg.summary, pl: pl?.summary } };
    }),
  );

/** The packages on offer: withdrawn ones have no page, no planner discount and no price. */
export const PACKAGES: ExcursionPackage[] = ALL_PACKAGES.filter((pkg) => !pkg.withdrawn);

export const getPackage = (slug: string) => PACKAGES.find((p) => p.slug === slug);

export type Tier = "standard" | "vip";
const tourType = (tier: Tier) => (tier === "vip" ? "private" : "group");

const cents = (euros: number) => Math.round(euros * 100);
const euros = (value: number) => value / 100;

const pricedVariants = (tour: Tour, city: DepartureHubSlug, tier: Tier): TourVariant[] => {
  const option = tour.departureOptions.find((o) => o.citySlug === city && o.isAvailable);
  if (!option) return [];
  return option.variants.filter(
    (v) =>
      v.tourType === tourType(tier) &&
      v.priceRule.basis === "per-person" &&
      (v.priceRule.adultPrice ?? 0) > 0,
  );
};

/** The options (night or meal) a tour offers in this tier and town, cheapest first. */
export function variantChoices(tour: Tour, city: DepartureHubSlug, tier: Tier) {
  return pricedVariants(tour, city, tier)
    .filter((v) => v.option)
    .sort((a, b) => a.priceRule.adultPrice! - b.priceRule.adultPrice!);
}

/**
 * Adult price per person: the base is the cheapest option, the supplement is
 * what the chosen option adds. Null when the tour is on request here.
 */
export function unitPrice(
  tour: Tour,
  city: DepartureHubSlug,
  tier: Tier,
  option?: VariantOption | null,
): { base: number; supplement: number } | null {
  const variants = pricedVariants(tour, city, tier);
  if (variants.length === 0) return null;
  const base = Math.min(...variants.map((v) => v.priceRule.adultPrice!));
  const chosen = option ? variants.find((v) => v.option === option) : undefined;
  return { base, supplement: chosen ? chosen.priceRule.adultPrice! - base : 0 };
}

/** Euros off one person's combined price; whole euros, never more than the price. */
export function discountFor(discount: PackageDiscount, combined: number): number {
  if (combined <= 0) return 0;
  const off =
    discount.type === "percent"
      ? Math.round((cents(combined) * discount.value) / 100 / 100) * 100
      : cents(discount.amount);
  return euros(Math.min(off, cents(combined)));
}

export interface PackageQuote {
  city: DepartureHubSlug;
  tier: Tier;
  items: { slug: string; price: number }[];
  combined: number;
  saving: number;
  price: number;
  savingPercent: number;
}

/** The package from one town, or null if any excursion is not priced there. */
export function quotePackage(
  pkg: ExcursionPackage,
  tours: Map<string, Tour>,
  city: DepartureHubSlug,
  tier: Tier = "standard",
): PackageQuote | null {
  const items: PackageQuote["items"] = [];
  for (const slug of pkg.tours) {
    const tour = tours.get(slug);
    const unit = tour && unitPrice(tour, city, tier);
    if (!unit) return null;
    items.push({ slug, price: unit.base });
  }
  const combined = euros(items.reduce((sum, item) => sum + cents(item.price), 0));
  const saving = discountFor(pkg.discount, combined);
  return {
    city,
    tier,
    items,
    combined,
    saving,
    price: euros(cents(combined) - cents(saving)),
    savingPercent: Math.round((saving / combined) * 100),
  };
}

/** What a party pays for the package: children up to 12 at half. */
export function packagePartyTotal(
  quote: Pick<PackageQuote, "price">,
  adults: number,
  children: number,
): { perAdult: number; perChild: number; total: number } {
  return {
    perAdult: quote.price,
    perChild: getChildUnitPrice(quote.price) ?? 0,
    total: partyTotal(quote.price, adults, children),
  };
}

/** The largest package whose excursions are all among these. */
export function matchingPackage(tourSlugs: readonly string[]): ExcursionPackage | undefined {
  return PACKAGES.filter((pkg) => pkg.tours.every((slug) => tourSlugs.includes(slug))).sort(
    (a, b) => b.tours.length - a.tours.length,
  )[0];
}

/**
 * The order on the homepage: the essentials, the Roman sites, then the
 * package for the season (sea from April to October, desert from November).
 */
export function homePackageOrder(slugs: readonly string[], month: number): string[] {
  const seasonal = month >= 4 && month <= 10 ? "short-escapes" : "sahara-and-beyond";
  const lead = ["essential-tunisia", "roman-tunisia", seasonal].filter((slug) => slugs.includes(slug));
  return [...lead, ...slugs.filter((slug) => !lead.includes(slug))];
}

/** Towns every excursion of the package leaves from, with a price. */
export function packageCities(pkg: ExcursionPackage, tours: Map<string, Tour>): DepartureHubSlug[] {
  return DEPARTURE_HUB_SLUGS.filter((city) => quotePackage(pkg, tours, city) !== null);
}

/** Months in which every excursion of the package runs. */
export function packageMonths(pkg: ExcursionPackage, tours: Map<string, Tour>): number[] {
  return Array.from({ length: 12 }, (_, i) => i + 1).filter((month) =>
    pkg.tours.every((slug) => {
      const months = tours.get(slug)?.operatingMonths;
      return !months?.length || months.includes(month);
    }),
  );
}

/** Whether a party of this many adults reaches the package minimum. */
export function meetsMinimum(pkg: ExcursionPackage, adults: number): boolean {
  return pkg.minGuests !== null && adults >= pkg.minGuests.value;
}

/** Days of the holiday the package fills: one per excursion day. */
export function packageDays(pkg: Pick<ExcursionPackage, "tours">, tours: ReadonlyMap<string, Pick<Tour, "durationDays">>): number {
  return pkg.tours.reduce((sum, slug) => sum + (tours.get(slug)?.durationDays ?? 1), 0);
}

// ───────────── the planner ─────────────

export interface PlanTrip {
  id: string;
  slug: string;
  city: DepartureHubSlug;
  option?: VariantOption | null;
}

export type PackageIssue =
  | "missing"
  | "city"
  /** The excursions do not all leave from the town the guest stays in. */
  | "mixed-cities"
  | "on-request"
  | "clash"
  /** Not bookable on its day, or outside the stay. */
  | "date"
  | "minimum"
  | "minimum-unset";

export interface PlanPricing {
  /** Per adult. */
  subtotal: number;
  supplements: number;
  discount: number;
  perPerson: number;
  party: number;
  onRequest: number;
  pricedCount: number;
  package: null | {
    slug: string;
    eligible: boolean;
    issues: { issue: PackageIssue; slug?: string }[];
    tripIds: string[];
    /** The package's own excursions per adult, before and after the discount; no options. */
    combined: number;
    price: number;
  };
}

/**
 * Prices a plan per adult and for the party. The package discount applies
 * once, to the base price of the package's own excursions: never to
 * supplements, never to a second copy of an excursion, never with a second package.
 */
export function pricePlan(input: {
  trips: PlanTrip[];
  tours: Map<string, Tour>;
  tier: Tier;
  adults: number;
  children?: number;
  packageSlug?: string | null;
  /** The town the guest stays in: the package leaves from there as a whole. */
  stayCity?: DepartureHubSlug;
  /** Trip ids caught in a date clash. */
  clashing?: Set<string>;
  /** Trip ids that cannot run on their day or do not fit the stay. */
  unavailable?: Set<string>;
}): PlanPricing {
  let subtotal = 0;
  let supplements = 0;
  let onRequest = 0;
  const units = new Map<string, { base: number; supplement: number } | null>();
  for (const trip of input.trips) {
    const tour = input.tours.get(trip.slug);
    const unit = tour ? unitPrice(tour, trip.city, input.tier, trip.option) : null;
    units.set(trip.id, unit);
    if (!unit) {
      onRequest += 1;
      continue;
    }
    subtotal += cents(unit.base);
    supplements += cents(unit.supplement);
  }

  let discount = 0;
  let pkgResult: PlanPricing["package"] = null;
  const pkg = input.packageSlug ? getPackage(input.packageSlug) : undefined;
  if (pkg) {
    const issues: { issue: PackageIssue; slug?: string }[] = [];
    const tripIds: string[] = [];
    const towns = new Set<DepartureHubSlug>(input.stayCity ? [input.stayCity] : []);
    let base = 0;
    for (const slug of pkg.tours) {
      // Only the first copy of each excursion counts.
      const trip = input.trips.find((t) => t.slug === slug);
      if (!trip) {
        issues.push({ issue: "missing", slug });
        continue;
      }
      tripIds.push(trip.id);
      towns.add(trip.city);
      const tour = input.tours.get(slug);
      if (!tour?.departureCitySlugs.includes(trip.city)) issues.push({ issue: "city", slug });
      const unit = units.get(trip.id);
      if (!unit) issues.push({ issue: "on-request", slug });
      else base += cents(unit.base);
      if (input.clashing?.has(trip.id)) issues.push({ issue: "clash", slug });
      else if (input.unavailable?.has(trip.id)) issues.push({ issue: "date", slug });
    }
    // One package, one departure town: its price is worked out per town.
    if (towns.size > 1) issues.push({ issue: "mixed-cities" });
    // The package price needs the party to reach the package minimum (adults).
    if (pkg.minGuests === null) issues.push({ issue: "minimum-unset" });
    else if (input.adults < pkg.minGuests.value) issues.push({ issue: "minimum" });
    const eligible = issues.length === 0;
    if (eligible) discount = cents(discountFor(pkg.discount, euros(base)));
    pkgResult = {
      slug: pkg.slug,
      eligible,
      issues,
      tripIds,
      combined: euros(base),
      price: euros(base - discount),
    };
  }

  const perPerson = subtotal + supplements - discount;
  return {
    subtotal: euros(subtotal),
    supplements: euros(supplements),
    discount: euros(discount),
    perPerson: euros(perPerson),
    party: partyTotal(euros(perPerson), input.adults, input.children),
    onRequest,
    pricedCount: input.trips.length - onRequest,
    package: pkgResult,
  };
}
