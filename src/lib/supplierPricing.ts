import source from "../../data/tours-sans-soucis-sources.json";
import type { QuotePrice, Tour } from "@/types/domain";

const listings = new Map(source.listings.map((listing) => [listing.slug, listing.pricing]));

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
        const enquiry = unit !== "per-person" || rule.basis === "on-request";
        return {
          ...variant,
          priceRule: {
            ...rule,
            basis: enquiry ? "on-request" : "per-person",
            adultPrice: enquiry ? null : amount,
            childPrice: null,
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
