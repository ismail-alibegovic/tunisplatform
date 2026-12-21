import { getSupplierCards, makeOwnedCard } from "@/lib/supplierCatalogue";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CIRCUIT_STARTS } from "@/lib/circuitFilters";
import { DJERBA_PRODUCT_SLUGS } from "@/lib/djerbaPricing";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getCircuitPlanCopy } from "@/lib/i18n/circuitPlan";
import {
  CircuitEndpointSchema,
  DEPARTURE_HUB_SLUGS,
  JourneyPointSchema,
  MAINLAND_HUB_SLUGS,
  TourSchema,
} from "@/types/domain";

// Adaymore departs from six mainland towns and three airports. Since the
// operator update of 20 December 2026, Djerba is a separate island hub with
// only products recorded in the supplier inventory
// (data/supplier-inventory.json). Zarzis stays out everywhere, and the
// Djerba catalogue removed on 19 December (docs/DJERBA-ZARZIS-REMOVAL.md) must
// not come back.
const DJERBA = /djerba|jerba|d[żz]erb|houmt|midoun|guellala|ajim\b/i;
const ZARZIS = /zarzis|jarjis/i;
const MAINLAND = ["monastir", "sousse", "port-el-kantaoui", "mahdia", "hammamet", "tunis"];
const AIRPORTS = ["monastir-airport", "enfidha-airport", "tunis-airport"];
const AUTHORISED_DJERBA = [
  "djerba-crocodile-park-heritage-museum",
  "djerba-hidden-gems-half-day",
  "djerba-cultural-and-berber-heritage-day",
  "djerba-ksar-ghilane-matmata-jeep-day",
  "djerba-south-tunisia-two-day",
  "djerba-tozeur-matmata-douz-two-day",
  "djerba-tataouine-chenini-berber-villages-day",
  "djerba-douz-matmata-toujane-jeep-day",
  "djerba-matmata-toujane-berber-day",
  "djerba-houmt-souk-night-walk-street-food",
  "djerba-guellala-pottery-museum-sunset",
  "djerba-lac-sale-douiret-berber-day",
  "djerba-sahara-camp-overnight-4x4",
  "djerba-ksar-ghilane-sunset-4x4",
  "djerba-tataouine-chenini-half-day",
  "djerba-tataouine-chenini-sunset-dinner",
  "djerba-three-deserts-tataouine-day",
  "djerba-star-wars-tataouine-matmata-private",
  "djerba-ksar-ghilane-hallouf-camel-day",
  "djerba-ksar-ghilane-oasis-dinner-4x4-day",
  "djerba-tataouine-and-island-highlights-day",
  "djerba-home-cooking-class",
  "djerba-star-wars-three-day-circuit",
  "djerba-desert-camps-three-day-circuit",
];
// Excluded as specialist activities that need contractors the operator has
// not secured (docs/DJERBA-SUPPLIER-INVENTORY.md). They must never appear.
const EXCLUDED_DJERBA = ["djerba-buggy-beach-and-off-road"];
// The Djerba-start programme removed on 19 December must never be restored.
const REMOVED = ["five-day-troglodytes-ksour-and-grand-erg"];

const root = process.cwd();
const readJson = (file: string) =>
  JSON.parse(readFileSync(path.join(root, file), "utf8")) as unknown;
const tours = (readJson("data/excursions.json") as unknown[]).map((t) => TourSchema.parse(t));
const plOverlays = readJson("data/i18n/pl/excursions.pl.json") as Record<string, Record<string, unknown>>;
const isDjerbaProduct = (slug: string) => AUTHORISED_DJERBA.includes(slug);
// FAQs may explain that Djerba is outside the mainland area; everything else is checked.
const withoutFaqs = (record: Record<string, unknown>) => ({ ...record, faqs: undefined });

describe("departure scope: six mainland towns and the separate Djerba hub", () => {
  it("keeps the six mainland towns plus Djerba, and nothing else", () => {
    expect([...MAINLAND_HUB_SLUGS].sort()).toEqual([...MAINLAND].sort());
    expect([...DEPARTURE_HUB_SLUGS].sort()).toEqual([...MAINLAND, "djerba"].sort());
    const destinations = readJson("data/destinations.json") as { slug: string }[];
    expect(destinations.map((d) => d.slug).sort()).toEqual([...MAINLAND, "djerba"].sort());
  });

  it("authorises exactly the Djerba products recorded from the one supplier offer", () => {
    expect([...DJERBA_PRODUCT_SLUGS].sort()).toEqual([...AUTHORISED_DJERBA].sort());
    const fromDjerba = tours.filter((t) => t.departureCitySlugs.includes("djerba")).map((t) => t.slug);
    expect(fromDjerba.sort()).toEqual([...AUTHORISED_DJERBA].sort());
    for (const slug of EXCLUDED_DJERBA) {
      expect(tours.map((t) => t.slug), slug).not.toContain(slug);
      expect(plOverlays[slug], slug).toBeUndefined();
    }
  });

  it("offers only Monastir, Enfidha-Hammamet and Tunis-Carthage airports, and keeps Djerba out of the shared circuit copy", () => {
    const airports = (list: readonly string[]) => list.filter((p) => p.endsWith("-airport")).sort();
    expect(airports(JourneyPointSchema.options)).toEqual([...AIRPORTS].sort());
    expect(airports(CircuitEndpointSchema.options)).toEqual([...AIRPORTS].sort());
    expect(airports(CIRCUIT_STARTS)).toEqual([...AIRPORTS].sort());
    for (const locale of ["en", "pl"] as const) {
      const copy = JSON.stringify([getJourneysCopy(locale), getCircuitPlanCopy(locale)])
        // The start filter names every town, Djerba included.
        .replace(/"djerba":"[^"]+"/, "");
      expect(copy, locale).not.toMatch(DJERBA);
      expect(copy, locale).not.toMatch(ZARZIS);
    }
  });

  it("keeps Djerba products on the island and mainland products off it", () => {
    for (const tour of tours) {
      if (isDjerbaProduct(tour.slug)) {
        expect(tour.primaryDepartureCity, tour.slug).toBe("djerba");
        expect(tour.departureCitySlugs, tour.slug).toEqual(["djerba"]);
        expect([1, 2, 3], tour.slug).toContain(tour.durationDays);
        for (const option of tour.departureOptions) {
          expect(option.citySlug, tour.slug).toBe("djerba");
          expect(option.pickupLocationIds.every((id) => id.startsWith("djerba-")), tour.slug).toBe(true);
        }
        continue;
      }
      expect(MAINLAND, tour.slug).toContain(tour.primaryDepartureCity);
      for (const city of tour.departureCitySlugs) expect(MAINLAND, tour.slug).toContain(city);
      for (const option of tour.departureOptions) {
        expect(MAINLAND, tour.slug).toContain(option.citySlug);
        expect(JSON.stringify(option), tour.slug).not.toMatch(DJERBA);
      }
      for (const end of [...(tour.circuit?.arrival ?? []), ...(tour.circuit?.departure ?? [])]) {
        expect(["hotel", ...AIRPORTS], tour.slug).toContain(end);
      }
    }
  });

  it("never names Djerba in a mainland programme, and Zarzis nowhere (EN and PL)", () => {
    for (const tour of tours) {
      const record = tour as unknown as Record<string, unknown>;
      expect(JSON.stringify(record), tour.slug).not.toMatch(ZARZIS);
      const pl = plOverlays[tour.slug];
      if (pl) expect(JSON.stringify(pl), `${tour.slug} (pl)`).not.toMatch(ZARZIS);
      if (isDjerbaProduct(tour.slug)) continue;
      expect(JSON.stringify(withoutFaqs(record)), tour.slug).not.toMatch(DJERBA);
      if (pl) expect(JSON.stringify(withoutFaqs(pl)), `${tour.slug} (pl)`).not.toMatch(DJERBA);
    }
    expect(JSON.stringify(readJson("data/routes.json"))).not.toMatch(DJERBA);
    expect(JSON.stringify(readJson("data/routes.json"))).not.toMatch(ZARZIS);
  });

  it("never mixes Djerba and the mainland in a package, and keeps Djerba out of collections", () => {
    const packages = readJson("data/packages.json") as { slug: string; tours: string[] }[];
    for (const pkg of packages) {
      const island = pkg.tours.filter(isDjerbaProduct).length;
      expect([0, pkg.tours.length], pkg.slug).toContain(island);
      if (island === 0) expect(JSON.stringify(pkg), pkg.slug).not.toMatch(DJERBA);
    }
    expect(JSON.stringify(readJson("data/collections.json"))).not.toMatch(DJERBA);
  });

  it("keeps removed programmes out of every data file", () => {
    for (const file of readdirSync(path.join(root, "data"), { recursive: true }) as string[]) {
      const full = path.join(root, "data", file);
      if (!file.endsWith(".json") || !statSync(full).isFile()) continue;
      const text = readFileSync(full, "utf8");
      for (const slug of REMOVED) expect(text, file).not.toContain(slug);
    }
  });

  it("keeps Zarzis out of the pickup system and excludes it from direct-offer departures", () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return entry.name === "__tests__" ? [] : walk(full);
        return /\.(ts|tsx|json)$/.test(entry.name) ? [full] : [];
      });
    for (const file of walk(path.join(root, "src"))) {
      const relative = path.relative(root, file);
      // Adaymore's preview may mention a town as a place visited, not a pickup hub.
      if (relative === "src/lib/supplierCatalogue.ts") continue;
      expect(readFileSync(file, "utf8"), relative).not.toMatch(ZARZIS);
    }
    for (const card of getSupplierCards()) expect(makeOwnedCard(card, "en").departure).not.toMatch(ZARZIS);
  });
});
