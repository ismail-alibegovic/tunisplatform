import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  discountFor,
  PACKAGES,
  packageCities,
  packageDays,
  packageMonths,
  pricePlan,
  quotePackage,
  unitPrice,
  variantChoices,
  type PlanTrip,
} from "@/lib/packages";
import frCatalog from "@/lib/i18n/catalogs/fr.json";
import deCatalog from "@/lib/i18n/catalogs/de.json";
import itCatalog from "@/lib/i18n/catalogs/it.json";
import bsCatalog from "@/lib/i18n/catalogs/bs.json";
import { isDateAvailableForTour } from "@/lib/availability";
import { registerCatalog } from "@/lib/i18n/catalog";
import { getPackagesCopy } from "@/lib/i18n/packages";
import { spanOf } from "@/lib/planEdit";
import { TourSchema, type DepartureHubSlug, type Tour } from "@/types/domain";

// The 2026 commercial revision (docs/COMMERCIAL-PRICING-REVISION.md).
const root = process.cwd();
const readJson = (file: string) => JSON.parse(readFileSync(path.join(root, file), "utf8")) as unknown;
const tours = (readJson("data/excursions.json") as unknown[]).map((t) => TourSchema.parse(t));
const bySlug = new Map(tours.map((t) => [t.slug, t]));
const tour = (slug: string) => {
  const found = bySlug.get(slug);
  if (!found) throw new Error(`missing ${slug}`);
  return found;
};
type PlOverlay = {
  departureOptions?: Record<string, { variants: Record<string, { title?: string }> }>;
};
const pl = readJson("data/i18n/pl/excursions.pl.json") as Record<string, PlOverlay>;
const routes = readJson("data/routes.json") as Record<string, unknown>;
const collections = readJson("data/collections.json") as unknown;
const plCollections = readJson("data/i18n/pl/collections.pl.json") as unknown;
type Line = { tier: "standard" | "vip"; option: string | null; price: number | null };
const inventory = readJson("docs/pricing-inventory.json") as {
  slug: string;
  days: number;
  status: string;
  before: Record<string, Line[]>;
  after: Record<string, Line[]> | null;
}[];

const variants = (t: Tour, tier: "standard" | "vip") =>
  t.departureOptions.flatMap((o) =>
    o.variants.filter((v) => v.tourType === (tier === "vip" ? "private" : "group")),
  );
const prices = (t: Tour, tier: "standard" | "vip") =>
  variants(t, tier).flatMap((v) => (v.priceRule.adultPrice ? [v.priceRule.adultPrice] : []));
const from = (t: Tour, tier: "standard" | "vip" = "standard") => Math.min(...prices(t, tier));

const REMOVED = [
  "private-mediterranean-yacht-charter",
  "four-day-new-year-in-the-sahara",
  "seven-day-sahara-camel-expedition",
  "mediterranean-catamaran-sailing",
];

describe("client prices", () => {
  // Cheapest Standard price ("from"), as the client set it.
  const CLIENT: Record<string, number> = {
    "tunis-medina-carthage-sidi-bou-said": 50,
    "el-jem-kairouan-day": 45,
    "carthage-sidi-bou-said-half-day": 32,
    "kairouan-monastir-day": 45,
    "el-jem-monastir-day": 40,
    "dougga-testour-heritage-day": 79,
    "friguia-animal-park-family-safari": 35,
    "four-day-berber-ksour-tataouine-ghilane-circuit": 350,
    "four-day-northern-roman-coral-coast-unesco-circuit": 360,
    "five-day-star-wars-unesco-grand-tunisia-circuit": 440,
    "seven-day-north-to-south-grand-circuit": 900,
    "eight-day-coast-and-oasis-from-your-hotel": 950,
    "ten-day-grand-tour-of-tunisia": 1150,
    "eleven-day-coast-to-coast-road-trip": 1250,
    "eleven-day-classic-grand-tour-cap-bon-zaghouan": 1250,
  };

  it("are the starting Standard price, marked client-confirmed", () => {
    for (const [slug, price] of Object.entries(CLIENT)) {
      expect(from(tour(slug)), slug).toBe(price);
      for (const v of variants(tour(slug), "standard")) {
        expect(v.priceRule.priceStatus, slug).toBe("client-confirmed");
      }
    }
  });

  it("keep the two unchanged excursions exactly as they were", () => {
    expect(from(tour("zaghouan-zriba-el-oulia-mountain-hike"))).toBe(52);
    expect(from(tour("zriba-el-oulia-zaghouan"))).toBe(48);
    for (const slug of ["zaghouan-zriba-el-oulia-mountain-hike", "zriba-el-oulia-zaghouan"]) {
      const row = inventory.find((r) => r.slug === slug)!;
      expect(row.after).toEqual(row.before);
    }
  });

  it("sell Testour & Dougga from Hammamet only", () => {
    expect(tour("dougga-testour-heritage-day").departureCitySlugs).toEqual(["hammamet"]);
    expect(Object.keys(pl["dougga-testour-heritage-day"].departureOptions ?? {})).toEqual(["hammamet"]);
  });

  it("price Carthage with and without lunch in every town", () => {
    const carthage = tour("carthage-sidi-bou-said-half-day");
    for (const option of carthage.departureOptions) {
      for (const tier of ["standard", "vip"] as const) {
        const choices = variantChoices(carthage, option.citySlug, tier);
        expect(choices.map((v) => v.option)).toEqual(["without-meal", "with-meal"]);
        expect(choices[1].priceRule.adultPrice! - choices[0].priceRule.adultPrice!).toBe(13);
      }
    }
    const tunis = unitPrice(carthage, "tunis", "standard", "with-meal");
    expect(tunis).toEqual({ base: 32, supplement: 13 });
    // Carthage with lunch never costs more than the fuller Tunis day from the same town.
    for (const option of carthage.departureOptions) {
      const withMeal = unitPrice(carthage, option.citySlug, "standard", "with-meal")!;
      const fullDay = unitPrice(tour("tunis-medina-carthage-sidi-bou-said"), option.citySlug, "standard")!;
      expect(withMeal.base + withMeal.supplement).toBeLessThanOrEqual(fullDay.base);
    }
  });
});

describe("two-day Sahara", () => {
  it("offers a hotel night at 120 and a camp night at 140 on the Sahara Express", () => {
    const express = tour("two-day-sahara-express");
    for (const option of express.departureOptions) {
      const std = variantChoices(express, option.citySlug, "standard");
      expect(std.map((v) => [v.option, v.priceRule.adultPrice])).toEqual([
        ["hotel", 120],
        ["camp", 140],
      ]);
      expect(variantChoices(express, option.citySlug, "vip").map((v) => v.option)).toEqual(["hotel", "camp"]);
      expect(pl["two-day-sahara-express"].departureOptions![option.citySlug].variants).toEqual(
        expect.objectContaining(Object.fromEntries(std.map((v) => [v.id, expect.objectContaining({ title: expect.any(String) })]))),
      );
    }
  });

  it("never invents a night the route does not offer", () => {
    const ghilane = variants(tour("two-day-ksar-ghilane-matmata"), "standard");
    expect(new Set(ghilane.map((v) => v.option))).toEqual(new Set(["camp"]));
    expect(new Set(ghilane.map((v) => v.priceRule.adultPrice))).toEqual(new Set([140]));
    const starWars = variants(tour("two-day-star-wars-desert-oases"), "standard");
    expect(new Set(starWars.map((v) => v.option))).toEqual(new Set(["hotel"]));
    expect(new Set(starWars.map((v) => v.priceRule.adultPrice))).toEqual(new Set([120]));
    expect(prices(tour("two-day-private-desert-camp-starlight"), "standard")).toEqual([]);
  });
});

describe("revised prices", () => {
  const before = (row: (typeof inventory)[number], tier: "standard" | "vip") =>
    Object.values(row.before).flat().filter((l) => l.tier === tier && l.price);
  const after = (row: (typeof inventory)[number], tier: "standard" | "vip") =>
    Object.values(row.after ?? {}).flat().filter((l) => l.tier === tier && l.price);

  it("cut every other priced product by at most 20%, never raising it", () => {
    for (const row of inventory.filter((r) => r.status === "proposed")) {
      const old = Math.min(...before(row, "standard").map((l) => l.price!));
      const now = Math.min(...after(row, "standard").map((l) => l.price!));
      if (!Number.isFinite(old)) continue;
      expect(now, row.slug).toBeLessThanOrEqual(old);
      expect(now, row.slug).toBeGreaterThanOrEqual(Math.floor(old * 0.8));
    }
  });

  it("land on commercial price points", () => {
    for (const row of inventory.filter((r) => r.status === "proposed")) {
      for (const line of after(row, "standard")) {
        const p = line.price!;
        expect(p >= 300 ? p % 10 === 0 : [5, 9].includes(p % 10) || p % 10 === 0, `${row.slug} ${p}`).toBe(true);
      }
    }
  });

  it("price longer journeys above shorter ones", () => {
    const circuitFrom = (days: number) =>
      tours
        .filter((t) => t.durationDays === days && prices(t, "standard").length)
        .map((t) => from(t));
    const lengths = [...new Set(tours.map((t) => t.durationDays))].filter((d) => d >= 3).sort((a, b) => a - b);
    for (let i = 1; i < lengths.length; i += 1) {
      const shorter = circuitFrom(lengths[i - 1]);
      const longer = circuitFrom(lengths[i]);
      if (!shorter.length || !longer.length) continue;
      expect(Math.min(...longer), `${lengths[i]} days`).toBeGreaterThan(Math.max(...shorter));
    }
  });

  it("keep on request what had no price", () => {
    for (const slug of [
      "nine-day-unesco-heritage-journey",
      "five-day-authentic-tunisia-zaghouan-carthage-cap-bon",
      "two-day-private-desert-camp-starlight",
    ]) {
      expect(prices(tour(slug), "standard"), slug).toEqual([]);
    }
  });
});

describe("Standard and VIP", () => {
  it("price VIP above Standard, per person, from the same town", () => {
    for (const t of tours) {
      for (const option of t.departureOptions) {
        for (const option2 of ["hotel", "camp", "without-meal", "with-meal", undefined] as const) {
          const std = unitPrice(t, option.citySlug, "standard", option2);
          const vip = unitPrice(t, option.citySlug, "vip", option2);
          if (std && vip) {
            expect(vip.base + vip.supplement, `${t.slug} ${option.citySlug}`).toBeGreaterThan(std.base + std.supplement);
          }
        }
        for (const v of option.variants) {
          expect(["per-person", "on-request"], t.slug).toContain(v.priceRule.basis);
        }
      }
    }
  });

  it("mark every VIP price not set by the client as indicative", () => {
    // The eco-farm has only a private version and the client priced the product
    // (€55). Prices matched from "privée" lines (Monastir €49) stay proposed.
    const clientVip = new Set(["zaghouan-countryside-farm-culinary-day"]);
    for (const t of tours) {
      if (clientVip.has(t.slug)) continue;
      for (const v of variants(t, "vip")) {
        if (v.priceRule.basis !== "per-person") continue;
        const unchanged = ["zaghouan-zriba-el-oulia-mountain-hike", "zriba-el-oulia-zaghouan"].includes(t.slug);
        if (!unchanged) expect(v.priceRule.priceStatus, t.slug).toBe("proposed");
      }
    }
  });
});

describe("removed products", () => {
  it("are gone from the catalogue, the Polish overlay, routes and collections", () => {
    const text = JSON.stringify([collections, plCollections, readJson("data/packages.json")]);
    for (const slug of REMOVED) {
      expect(bySlug.has(slug), slug).toBe(false);
      expect(pl[slug], slug).toBeUndefined();
      expect(routes[slug], slug).toBeUndefined();
      expect(text).not.toContain(slug);
    }
    expect(tours).toHaveLength(66);
  });
});

describe("packages", () => {
  const city: DepartureHubSlug = "monastir";

  it("take percent or fixed discounts in whole euros, never above the price", () => {
    expect(discountFor({ type: "percent", value: 10 }, 234)).toBe(23);
    expect(discountFor({ type: "percent", value: 7.5 }, 99.9)).toBe(7);
    expect(discountFor({ type: "fixed", amount: 15 }, 120)).toBe(15);
    expect(discountFor({ type: "fixed", amount: 500 }, 120)).toBe(120);
    expect(discountFor({ type: "percent", value: 10 }, 0)).toBe(0);
  });

  it("sum the current prices and stay between 5% and 10% off, proposed", () => {
    expect(PACKAGES.length).toBeGreaterThanOrEqual(6);
    for (const pkg of PACKAGES) {
      expect(pkg.status).toBe("proposed");
      expect(pkg.title.pl).not.toBe(pkg.title.en);
      for (const slug of pkg.tours) expect(bySlug.has(slug), `${pkg.slug}: ${slug}`).toBe(true);
      const anyCity = (["monastir", "hammamet", "sousse", "tunis", "mahdia", "port-el-kantaoui", "djerba"] as const)
        .map((c) => quotePackage(pkg, bySlug, c))
        .find(Boolean);
      expect(anyCity, pkg.slug).toBeTruthy();
      const q = anyCity!;
      expect(q.combined).toBe(q.items.reduce((s, i) => s + i.price, 0));
      expect(q.price).toBe(q.combined - q.saving);
      expect(q.savingPercent, pkg.slug).toBeGreaterThanOrEqual(5);
      expect(q.savingPercent, pkg.slug).toBeLessThanOrEqual(10);
    }
  });

  it("skip a town where one excursion does not run", () => {
    const roman = PACKAGES.find((p) => p.slug === "roman-tunisia")!;
    expect(quotePackage(roman, bySlug, "monastir")).toBeNull();
    expect(quotePackage(roman, bySlug, "hammamet")).not.toBeNull();
  });

  const essential = PACKAGES.find((p) => p.slug === "essential-tunisia")!;
  const trips = (extra: Partial<PlanTrip>[] = []): PlanTrip[] => [
    ...essential.tours.map((slug, i) => ({ id: `t${i}`, slug, city })),
    ...extra.map((e, i) => ({ id: `x${i}`, slug: e.slug!, city: e.city ?? city, option: e.option })),
  ];

  it("discount the plan once, for the whole party", () => {
    const plan = pricePlan({ trips: trips(), tours: bySlug, tier: "standard", adults: 4, packageSlug: essential.slug });
    const quote = quotePackage(essential, bySlug, city)!;
    expect(plan.package?.eligible).toBe(true);
    expect(plan.subtotal).toBe(quote.combined);
    expect(plan.discount).toBe(quote.saving);
    expect(plan.perPerson).toBe(quote.price);
    expect(plan.party).toBe(quote.price * 4);
  });

  it("never discount a supplement or a second copy of an excursion", () => {
    const base = pricePlan({ trips: trips(), tours: bySlug, tier: "standard", adults: 4, packageSlug: essential.slug });
    const camp = pricePlan({
      trips: trips().map((t) => (t.slug === "two-day-sahara-express" ? { ...t, option: "camp" as const } : t)),
      tours: bySlug,
      tier: "standard",
      adults: 4,
      packageSlug: essential.slug,
    });
    expect(camp.supplements).toBe(20);
    expect(camp.discount).toBe(base.discount);
    expect(camp.perPerson).toBe(base.perPerson + 20);
    const twice = pricePlan({
      trips: trips([{ slug: "el-jem-kairouan-day" }]),
      tours: bySlug,
      tier: "standard",
      adults: 4,
      packageSlug: essential.slug,
    });
    expect(twice.discount).toBe(base.discount);
    expect(twice.subtotal).toBe(base.subtotal + 45);
  });

  it("withhold the discount when the package is broken", () => {
    const run = (input: Partial<Parameters<typeof pricePlan>[0]>) =>
      pricePlan({ trips: trips(), tours: bySlug, tier: "standard", adults: 4, packageSlug: essential.slug, ...input });
    const missing = run({ trips: trips().slice(1) });
    expect(missing.discount).toBe(0);
    expect(missing.package?.issues).toEqual([{ issue: "missing", slug: essential.tours[0] }]);
    const clash = run({ clashing: new Set(["t0"]) });
    expect(clash.discount).toBe(0);
    expect(clash.package?.issues[0].issue).toBe("clash");
    const roman = PACKAGES.find((p) => p.slug === "roman-tunisia")!;
    const wrongTown = pricePlan({
      trips: roman.tours.map((slug, i) => ({ id: `r${i}`, slug, city: "monastir" as const })),
      tours: bySlug,
      tier: "standard",
      adults: 4,
      packageSlug: roman.slug,
    });
    expect(wrongTown.discount).toBe(0);
    expect(wrongTown.package?.issues.map((i) => i.issue)).toContain("city");
    const vip = run({ tier: "vip", trips: [{ id: "v", slug: "nine-day-unesco-heritage-journey", city }, ...trips()] });
    expect(vip.onRequest).toBe(1);
  });

  it("need one departure town for all, the one the guest stays in", () => {
    const run = (input: Partial<Parameters<typeof pricePlan>[0]>) =>
      pricePlan({ trips: trips(), tours: bySlug, tier: "standard", adults: 4, packageSlug: essential.slug, stayCity: city, ...input });
    expect(run({}).package?.eligible).toBe(true);
    // Each excursion leaves from Sousse too, so only the mix is wrong.
    const mixed = run({ trips: trips().map((t, i) => (i === 0 ? { ...t, city: "sousse" as const } : t)) });
    expect(mixed.package?.issues).toEqual([{ issue: "mixed-cities" }]);
    expect(mixed.discount).toBe(0);
    const elsewhere = run({ stayCity: "sousse" });
    expect(elsewhere.package?.issues).toEqual([{ issue: "mixed-cities" }]);
    expect(run({ stayCity: "sousse", trips: trips().map((t) => ({ ...t, city: "sousse" as const })) }).package?.eligible).toBe(true);
  });

  it("withhold the discount for a day that is not possible or outside the stay", () => {
    const late = pricePlan({
      trips: trips(), tours: bySlug, tier: "standard", adults: 4, packageSlug: essential.slug, unavailable: new Set(["t1"]),
    });
    expect(late.package?.issues).toEqual([{ issue: "date", slug: essential.tours[1] }]);
    expect(late.discount).toBe(0);
  });

  it("fit the stay they recommend: every excursion runs on its own day from every town", () => {
    const now = new Date(2027, 0, 1);
    for (const pkg of PACKAGES) {
      const month = packageMonths(pkg, bySlug)[0];
      const start = `2027-${String(month).padStart(2, "0")}-10`;
      for (const town of packageCities(pkg, bySlug)) {
        // Best fit over the seven weekdays a holiday can start on.
        const place = (left: string[], busy: string[], window: string[]): boolean =>
          left.length === 0 ||
          left.some((slug) =>
            window.some((date) => {
              const span = spanOf(date, tour(slug).durationDays);
              return (
                span.every((day) => window.includes(day) && !busy.includes(day)) &&
                isDateAvailableForTour(tour(slug), date, town, now).available &&
                place(left.filter((s) => s !== slug), [...busy, ...span], window)
              );
            }),
          );
        const fits = spanOf(start, 7).some((first) => place(pkg.tours, [], spanOf(first, packageDays(pkg, bySlug))));
        expect(fits, `${pkg.slug} from ${town}`).toBe(true);
      }
    }
  });

  it("offer a family combination on land all year, without a boat", () => {
    const land = PACKAGES.find((p) => p.slug === "family-land-adventure")!;
    expect(packageMonths(land, bySlug)).toHaveLength(12);
    expect(packageCities(land, bySlug)).toEqual(expect.arrayContaining(["monastir", "sousse", "hammamet", "mahdia"]));
    for (const slug of land.tours) expect(slug).not.toMatch(/pirate|boat|cruise|sea/);
    const line = (tours: string[]) => [...tours].sort().join();
    expect(new Set(PACKAGES.map((p) => line(p.tours))).size).toBe(PACKAGES.length);
  });

  it("say how many excursions the price covers, naturally in six languages", () => {
    registerCatalog("fr", frCatalog);
    registerCatalog("de", deCatalog);
    registerCatalog("it", itCatalog);
    registerCatalog("bs", bsCatalog);
    const say = (l: "en" | "pl" | "fr" | "de" | "it" | "bs") => [2, 3, 5].map((n) => getPackagesCopy(l).allIncluded(n));
    expect(say("en")).toEqual(["both excursions included", "all 3 excursions included", "all 5 excursions included"]);
    expect(say("pl")).toEqual(["obie wycieczki w cenie", "wszystkie 3 wycieczki w cenie", "wszystkich 5 wycieczek w cenie"]);
    expect(say("fr")).toEqual(["les deux excursions incluses", "les 3 excursions incluses", "les 5 excursions incluses"]);
    expect(say("de")).toEqual(["beide Ausflüge inklusive", "alle 3 Ausflüge inklusive", "alle 5 Ausflüge inklusive"]);
    expect(say("it")).toEqual(["entrambe le escursioni incluse", "tutte le 3 escursioni incluse", "tutte le 5 escursioni incluse"]);
    expect(say("bs")).toEqual(["oba izleta uključena", "sva 3 izleta uključena", "svih 5 izleta uključeno"]);
  });

  it("apply the package price only from the package minimum, counting adults", () => {
    expect(essential.minGuests).toEqual({ value: 4, status: "proposed" });
    const run = (adults: number) =>
      pricePlan({ trips: trips(), tours: bySlug, tier: "standard", adults, packageSlug: essential.slug });
    const three = run(3);
    expect(three.discount).toBe(0);
    expect(three.package?.eligible).toBe(false);
    expect(three.package?.issues).toEqual([{ issue: "minimum" }]);
    expect(three.perPerson).toBe(three.subtotal);
    const four = run(4);
    expect(four.package?.eligible).toBe(true);
    expect(four.party).toBe(four.perPerson * 4);
  });

  it("price the Djerba culture and crocodiles proposal from the two operator prices, once", () => {
    const djerba = PACKAGES.find((p) => p.slug === "djerba-culture-and-crocodiles")!;
    const q = quotePackage(djerba, bySlug, "djerba")!;
    expect(q.items.map((i) => i.price)).toEqual([35, 45]);
    expect(q.combined).toBe(80);
    expect(q.saving).toBe(8);
    expect(q.price).toBe(72);
    expect(djerba.status).toBe("proposed");
    expect(quotePackage(djerba, bySlug, "monastir")).toBeNull();
  });

  it("show a saving that adds up and a percent that matches it", () => {
    for (const pkg of PACKAGES) {
      for (const city of ["monastir", "hammamet", "sousse", "tunis", "mahdia", "port-el-kantaoui", "djerba"] as const) {
        const q = quotePackage(pkg, bySlug, city);
        if (!q) continue;
        expect(Math.round((q.price + q.saving) * 100), `${pkg.slug}/${city}`).toBe(Math.round(q.combined * 100));
        expect(q.savingPercent, `${pkg.slug}/${city}`).toBe(Math.round((q.saving / q.combined) * 100));
      }
    }
  });

  it("say when a package only runs in season", () => {
    const months = (slug: string) => packageMonths(PACKAGES.find((p) => p.slug === slug)!, bySlug);
    expect(months("family-getaway")).toEqual([5, 6, 7, 8, 9, 10]);
    expect(months("short-escapes")).toEqual([4, 5, 6, 7, 8, 9, 10]);
    expect(months("essential-tunisia")).toHaveLength(12);
  });

  it("never take a price from an excursion whose itinerary does not match", () => {
    // "Sousse Médina, Kantaoui et Hergla" (€39): the tri-city tour has no Hergla stop.
    const tricity = tour("sahel-tricity-monastir-sousse-kantaoui");
    for (const v of tricity.departureOptions.flatMap((o) => o.variants)) {
      expect(v.priceRule.priceStatus).not.toBe("client-confirmed");
    }
    expect(tricity.checkpoints.some((c) => c.attractionId === "hergla")).toBe(false);
  });

  it("are written in Polish too", () => {
    for (const pkg of PACKAGES) {
      expect(pkg.summary.pl.length).toBeGreaterThan(20);
    }
  });
});
