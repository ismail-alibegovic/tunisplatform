import pricing from "../../data/djerba-pricing.json";

/**
 * Djerba pricing rule from the operator update of 20 December 2026:
 * the discoveryourtrip price is EUR 10 below the verified competitor price for a
 * comparable product, in the same pricing unit. Mainland prices are not
 * touched by this module. See docs/DJERBA-SUPPLIER-RESEARCH.md.
 */
export const DJERBA_REDUCTION_EUR = 10;

export type DjerbaPriceUnit = "per-person" | "per-vehicle" | "per-group";

export interface CompetitorPrice {
  /** Price shown on the competitor's listing, in euros. */
  amountEur: number;
  unit: DjerbaPriceUnit;
  /** ISO date the price was read on the listing. */
  verifiedOn: string;
}

export type DjerbaProposal =
  | { status: "proposed"; amountEur: number; unit: DjerbaPriceUnit; competitorEur: number }
  | { status: "pending"; reason: "no-verified-price" | "unit-mismatch" | "not-positive" | "invalid-price" };

const roundCents = (value: number) => Math.round(value * 100) / 100;

/**
 * Proposes a discoveryourtrip price from a verified competitor price. The units must
 * match: a per-person reduction is never taken from a per-buggy or per-group
 * price. Returns "pending" rather than inventing, rounding to zero or going
 * negative. The reduction is applied once; nothing else is discounted.
 */
export function proposeDjerbaPrice(
  competitor: CompetitorPrice | null,
  productUnit: DjerbaPriceUnit,
): DjerbaProposal {
  if (!competitor) return { status: "pending", reason: "no-verified-price" };
  if (!Number.isFinite(competitor.amountEur) || competitor.amountEur <= 0 || !competitor.verifiedOn) {
    return { status: "pending", reason: "invalid-price" };
  }
  if (competitor.unit !== productUnit) return { status: "pending", reason: "unit-mismatch" };
  const amountEur = roundCents(competitor.amountEur - DJERBA_REDUCTION_EUR);
  if (amountEur <= 0) return { status: "pending", reason: "not-positive" };
  return { status: "proposed", amountEur, unit: productUnit, competitorEur: competitor.amountEur };
}

export interface DjerbaProductRecord {
  slug: string;
  variantId: string;
  listingId: string;
  listingUrl: string;
  unit: DjerbaPriceUnit;
  verifiedPriceEur: number | null;
  promotionalPriceEur?: number | null;
  verifiedOn: string | null;
  status: string;
  note: string;
  /** How the supplier identity was established for this listing. */
  providerEvidence?: string;
  /** Unverified index snapshots in USD, for the operator's reference only. */
  usdSnapshots?: string;
  /** Exactly what is still needed to publish a price. */
  missing?: string;
  /** A per-adult price the operator set directly; it wins over the EUR 10 rule. */
  operatorPriceEur?: number;
  operatorConfirmedOn?: string;
  operatorSource?: string;
}

/** The only Djerba products the operator has authorised, from one supplier offer. */
export const DJERBA_PRODUCTS: readonly DjerbaProductRecord[] =
  pricing.products as DjerbaProductRecord[];

export const DJERBA_PRODUCT_SLUGS: readonly string[] = DJERBA_PRODUCTS.map((p) => p.slug);

export const DJERBA_SUPPLIER = pricing.supplier;

/** The proposal for each authorised product, from the recorded verified price. */
export function djerbaProposals(): { product: DjerbaProductRecord; proposal: DjerbaProposal }[] {
  return DJERBA_PRODUCTS.map((product) => ({
    product,
    proposal: proposeDjerbaPrice(
      product.verifiedPriceEur === null || !product.verifiedOn
        ? null
        : { amountEur: product.verifiedPriceEur, unit: product.unit, verifiedOn: product.verifiedOn },
      product.unit,
    ),
  }));
}
