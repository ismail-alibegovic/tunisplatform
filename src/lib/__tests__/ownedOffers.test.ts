import { describe, expect, it } from "vitest";
import { comparableOfferPrice, getOwnedOffer, getSupplierCards, independentSlug, makeOwnedCard, ownedPrice } from "@/lib/supplierCatalogue";

describe("direct Adaymore catalogue", () => {
  const cards = getSupplierCards();
  it("maps 65 cards to 64 real internal pages and retains the duplicate cooking card", () => {
    expect(cards).toHaveLength(65);
    expect(new Set(cards.map((c) => independentSlug(c.id))).size).toBe(64);
    expect(cards.filter((c) => c.id === "t1054570")).toHaveLength(2);
    expect(getOwnedOffer("adaymore-1175598")).toBeUndefined();
    for (const card of cards) {
      expect(getOwnedOffer(independentSlug(card.id))?.stops.length).toBeGreaterThan(0);
      expect(makeOwnedCard(card, "en").href).toBe(`/tours/${independentSlug(card.id)}`);
      expect(makeOwnedCard(card, "bs").title).toBeTruthy();
    }
  });
  it("subtracts exactly ten from the captured comparable quote without changing its unit", () => {
    for (const card of cards) {
      expect(ownedPrice(card)?.amount).toBe((card.price.promo ?? card.price.regular!) - 10);
    }
    expect(cards.filter((c) => comparableOfferPrice(c) === null).map((c) => c.id).sort()).toEqual(["t809885", "t873361"]);
    expect(ownedPrice(cards.find((c) => c.id === "t811692")!)).toEqual({ amount: 8, groupCapacity: null });
    expect(ownedPrice(cards.find((c) => c.id === "t869586")!)).toEqual({ amount: 210, groupCapacity: 2 });
  });
});
