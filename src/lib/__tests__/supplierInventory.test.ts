import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import excursions from "../../../data/excursions.json";
import inventory from "../../../data/supplier-inventory.json";
import { evaluateCatalogue } from "@/components/tours/catalogueEngine";
import { parseInitialCatalogueFilters } from "@/components/tours/catalogueFilters";
import { filterCircuits, NO_CIRCUIT_FILTERS } from "@/lib/circuitFilters";
import { toCircuitSummary } from "@/lib/circuitView";
import { DJERBA_PRODUCTS } from "@/lib/djerbaPricing";
import { OFFER_GROUPS, offerGroup } from "@/lib/hubRegion";
import { getLocalizedCircuits, getLocalizedTours, getTownOffer } from "@/lib/localizeData";

const { listings } = inventory;
const DECISIONS = ["new", "linked", "variant", "waiting", "not-for-sale"] as const;
const tours = excursions as { slug: string; title: string; departureCitySlugs: string[] }[];
const slugs = new Set(tours.map((t) => t.slug));

describe("supplier inventory (GetYourGuide supplier 410907)", () => {
  it("gives every source ID exactly one decision, with a reason", () => {
    expect(new Set(listings.map((l) => l.id)).size).toBe(listings.length);
    for (const listing of listings) {
      expect(DECISIONS as readonly string[], listing.id).toContain(listing.decision);
      expect(listing.reason.length, listing.id).toBeGreaterThan(20);
      expect(listing.url, listing.id).toContain(listing.id);
      expect(listing.title && listing.type && listing.duration, listing.id).toBeTruthy();
      expect(listing.departsFrom.length, listing.id).toBeGreaterThan(0);
      // A row read only from its card says which facts are missing.
      if (listing.source === "card") expect(listing.unconfirmed, listing.id).toContain("stops");
      else expect(listing.stops.length && listing.included.length, listing.id).toBeTruthy();
    }
  });

  it("adds up: cards, unique IDs and decisions", () => {
    const count = (d: string) => listings.filter((l) => l.decision === d).length;
    expect(Object.fromEntries(DECISIONS.map((d) => [d, count(d)]))).toEqual({
      new: 8,
      linked: 28,
      variant: 2,
      waiting: 6,
      "not-for-sale": 21,
    });
    expect(listings.reduce((sum, l) => sum + l.cards, 0)).toBe(inventory.cardsShown);
    expect(listings.filter((l) => l.cards === 0).map((l) => l.id)).toEqual(["t1175598"]);
  });

  it("points every sold listing at a product that exists, and nothing else at any", () => {
    for (const { id, decision, slug } of listings) {
      if (["new", "linked", "variant"].includes(decision)) expect(slugs.has(slug!), `${id} ${slug}`).toBe(true);
      else expect(slug, id).toBeNull();
    }
    // One new product per listing, and no product or title published twice.
    const added = listings.filter((l) => l.decision === "new").map((l) => l.slug);
    expect(new Set(added).size).toBe(added.length);
    expect(slugs.size).toBe(tours.length);
    expect(new Set(tours.map((t) => t.title)).size).toBe(tours.length);
  });

  it("records the source listing of every Djerba product", () => {
    for (const { listingId, slug } of DJERBA_PRODUCTS) {
      expect(listings.find((l) => l.id === listingId)?.slug, slug).toBe(slug);
    }
  });

  it("lists every row in the document", () => {
    const doc = readFileSync(path.join(process.cwd(), "docs/DJERBA-SUPPLIER-INVENTORY.md"), "utf8");
    for (const { id, slug } of listings) {
      const row = doc.split("\n").find((line) => line.startsWith(`| [${id}]`));
      expect(row, id).toBeDefined();
      if (slug) expect(row, id).toContain(slug);
    }
  });
});

describe("the whole Djerba offer is on its page and in the filters", () => {
  const fromDjerba = tours.filter((t) => t.departureCitySlugs.includes("djerba")).map((t) => t.slug).sort();

  it("puts every product in exactly one group of the page", async () => {
    const offer = await getTownOffer("djerba", "en");
    expect(offer.map((t) => t.slug).sort()).toEqual(fromDjerba);
    const sizes = Object.fromEntries(OFFER_GROUPS.map((g) => [g, offer.filter((t) => offerGroup(t) === g).length]));
    expect(sizes).toEqual({ island: 6, days: 13, journeys: 5 });
    // The page's own filter keeps the three-day circuits too, so the counts match the cards.
    const onPage = evaluateCatalogue(offer, parseInitialCatalogueFilters({ city: "djerba" }), "recommended", "en").availableTours;
    expect(onPage).toHaveLength(fromDjerba.length);
  });

  it("finds them with the town filter: excursions in the catalogue, circuits among the circuits", async () => {
    const filters = parseInitialCatalogueFilters({ city: "djerba" });
    const found = evaluateCatalogue(await getLocalizedTours("en"), filters, "recommended", "en").availableTours.map(({ tour }) => tour.slug);
    const circuits = filterCircuits((await getLocalizedCircuits("en")).map(toCircuitSummary), { ...NO_CIRCUIT_FILTERS, start: "djerba" });
    expect([...found, ...circuits.map((c) => c.slug)].sort()).toEqual(fromDjerba);
  });
});
