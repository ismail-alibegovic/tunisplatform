import source from "../../data/tours-sans-soucis-sources.json";
import { getChildUnitPrice } from "@/lib/pricing";
import type { QuotePrice, Tour } from "@/types/domain";

const listings = new Map(source.listings.map((listing) => [listing.slug, listing.pricing]));
const excluded = new Set(
  source.listings.filter((listing) => listing.stage === "excluded").map((listing) => listing.listingId),
);

/** Supplier listings kept out of the offer stay out, even if a later import brings the page back. */
export function isExcludedSupplierTour(tour: Pick<Tour, "slug">): boolean {
  return excluded.has(tour.slug.match(/-(t\d+)$/)?.[1] ?? "");
}

export function applySupplierPricing(tour: Tour): Tour {
  const pricing = listings.get(tour.slug);
  if (!pricing) return tour;
  const unit = pricing.unit as QuotePrice["unit"];
  const amount = pricing.amountEur;
  return {
    ...tour,
    editorialDescription: pricing.variantId ? tour.editorialDescription : tour.summary,
    departureOptions: tour.departureOptions.map((option) => ({
      ...option,
      variants: option.variants.map((variant) => {
        if (pricing.variantId && pricing.variantId !== variant.id) return variant;
        const rule = variant.priceRule;
        // A price the operator set (Ismail or Zohajr) wins over the EUR 10 rule.
        if (rule.priceStatus === "client-confirmed") return variant;
        const enquiry = unit !== "per-person" || rule.basis === "on-request";
        return {
          ...variant,
          priceRule: {
            ...rule,
            basis: enquiry ? "on-request" : "per-person",
            adultPrice: enquiry ? null : amount,
            childPrice: enquiry ? null : getChildUnitPrice(amount),
            currency: "EUR",
            priceStatus: "proposed",
            priceNote: undefined,
            quotePrice: enquiry ? { amount, unit, groupSize: pricing.groupSize } : undefined,
          },
        };
      }),
    })),
  };
}

export function getTourQuotePrice(tour: Pick<Tour, "departureOptions">): QuotePrice | undefined {
  return tour.departureOptions
    .filter((option) => option.isAvailable)
    .flatMap((option) => option.variants)
    .find((variant) => variant.priceRule.quotePrice)?.priceRule.quotePrice;
}
