import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { inclusionsFor } from "@/lib/inclusions";
import { describe, expect, it } from "vitest";
import { PACKAGES, quotePackage, unitPrice } from "@/lib/packages";
import { TourSchema, type DepartureHubSlug, type Tour } from "@/types/domain";

// One test per instruction of the operator's annotated PDF, with the row ids of
// docs/OPERATOR-PDF-ACCEPTANCE.md. These are regression checks: the corrections
// are already in the data and must stay there.
const root = process.cwd();
const readJson = (file: string) => JSON.parse(readFileSync(path.join(root, file), "utf8")) as unknown;
const tours = (readJson("data/excursions.json") as unknown[]).map((t) => TourSchema.parse(t));
const bySlug = new Map(tours.map((t) => [t.slug, t]));
const tour = (slug: string): Tour => {
  const found = bySlug.get(slug);
  if (!found) throw new Error(`missing ${slug}`);
  return found;
};
const group = (t: Tour) => t.departureOptions.flatMap((o) => o.variants.filter((v) => v.tourType === "group"));
const vip = (t: Tour) => t.departureOptions.flatMap((o) => o.variants.filter((v) => v.tourType === "private"));
const fromStandard = (t: Tour) => Math.min(...group(t).flatMap((v) => (v.priceRule.adultPrice ? [v.priceRule.adultPrice] : [])));
const standardIn = (t: Tour, city: DepartureHubSlug) => unitPrice(t, city, "standard")?.base ?? null;

// Every locale overlay directory that exists (pl today, more when enabled).
const overlayFiles = (name: string) =>
  readdirSync(path.join(root, "data/i18n"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => path.join("data/i18n", d.name, `${name}.${d.name}.json`))
    .filter((file) => existsSync(path.join(root, file)));

const REMOVED = {
  "PDF-02": "mediterranean-catamaran-sailing",
  "PDF-05": "private-mediterranean-yacht-charter",
  "PDF-18": "four-day-new-year-in-the-sahara",
  "PDF-21": "seven-day-sahara-camel-expedition",
} as const;

// The operator's written Standard prices ("from", the cheapest town).
const WRITTEN: { id: string; slug: string; price: number; town?: DepartureHubSlug; townOnly?: boolean }[] = [
  { id: "PDF-04", slug: "tunis-medina-carthage-sidi-bou-said", price: 50, town: "tunis" },
  { id: "PDF-06", slug: "el-jem-kairouan-day", price: 45 },
  { id: "PDF-07", slug: "carthage-sidi-bou-said-half-day", price: 32, town: "tunis" },
  { id: "PDF-08", slug: "kairouan-monastir-day", price: 45 },
  { id: "PDF-09", slug: "el-jem-monastir-day", price: 40 },
  { id: "PDF-10", slug: "dougga-testour-heritage-day", price: 79, town: "hammamet" },
  { id: "PDF-12", slug: "zaghouan-zriba-el-oulia-mountain-hike", price: 52, town: "hammamet" },
  // Agreed 21 Dec 2026 for Hammamet only; other towns are proposals until confirmed.
  { id: "PDF-13", slug: "zriba-el-oulia-zaghouan", price: 40, town: "hammamet", townOnly: true },
  { id: "PDF-16", slug: "four-day-berber-ksour-tataouine-ghilane-circuit", price: 350 },
  { id: "PDF-17", slug: "four-day-northern-roman-coral-coast-unesco-circuit", price: 360, town: "tunis" },
  { id: "PDF-19", slug: "five-day-star-wars-unesco-grand-tunisia-circuit", price: 440 },
  { id: "PDF-20", slug: "seven-day-north-to-south-grand-circuit", price: 900 },
  { id: "PDF-22", slug: "eight-day-coast-and-oasis-from-your-hotel", price: 950 },
  { id: "PDF-24", slug: "ten-day-grand-tour-of-tunisia", price: 1150 },
  { id: "PDF-25", slug: "eleven-day-coast-to-coast-road-trip", price: 1250 },
  { id: "PDF-26", slug: "eleven-day-classic-grand-tour-cap-bon-zaghouan", price: 1250 },
  { id: "PDF-32", slug: "friguia-animal-park-family-safari", price: 35, town: "hammamet" },
];

describe("operator PDF: written prices", () => {
  for (const row of WRITTEN) {
    it(`${row.id} ${row.slug} starts at EUR ${row.price}${row.town ? ` (${row.town})` : ""}, client-confirmed`, () => {
      const t = tour(row.slug);
      expect(fromStandard(t)).toBe(row.price);
      if (row.town) expect(standardIn(t, row.town)).toBe(row.price);
      const confirmed = row.townOnly ? group(t).filter((v) => v.id.includes(`-${row.town}-`)) : group(t);
      expect(confirmed.length).toBeGreaterThan(0);
      for (const v of confirmed) expect(v.priceRule.priceStatus).toBe("client-confirmed");
    });
  }

  // The client later tied lunch to the package: Standard never has it, VIP always does.
  it("PDF-07 Carthage & Sidi Bou Saïd: Standard is EUR 32 without lunch, with no lunch choice", () => {
    const t = tour("carthage-sidi-bou-said-half-day");
    expect(unitPrice(t, "tunis", "standard")).toEqual({ base: 32, supplement: 0 });
    expect(inclusionsFor(t.slug, "standard").lunch).toBe("not-included");
    expect(inclusionsFor(t.slug, "vip").lunch).toBe("included");
    for (const option of t.departureOptions) {
      expect(option.variants.filter((v) => v.tourType === "group")).toHaveLength(1);
      expect(option.variants.filter((v) => v.tourType === "private")).toHaveLength(1);
    }
  });

  it("PDF-10 Testour & Dougga departs from Hammamet only", () => {
    expect(tour("dougga-testour-heritage-day").departureCitySlugs).toEqual(["hammamet"]);
  });

  it("PDF-11 Zaghouan eco-farm is EUR 55, private only (mapping open: Q10)", () => {
    const t = tour("zaghouan-countryside-farm-culinary-day");
    expect(group(t)).toHaveLength(0);
    for (const v of vip(t)) {
      expect(v.priceRule.adultPrice).toBe(55);
      expect(v.priceRule.basis).toBe("per-person");
    }
  });
});

describe("operator PDF: two-day Sahara (PDF-14)", () => {
  const nights = (slug: string) =>
    new Map(group(tour(slug)).map((v) => [v.option ?? "", v.priceRule.adultPrice] as const));

  it("Sahara Express offers camp EUR 140 and hotel EUR 120", () => {
    expect(Object.fromEntries(nights("two-day-sahara-express"))).toEqual({ camp: 140, hotel: 120 });
  });
  it("Ksar Ghilane stays camp-only at EUR 140", () => {
    expect(Object.fromEntries(nights("two-day-ksar-ghilane-matmata"))).toEqual({ camp: 140 });
  });
  it("Star Wars & Desert Oases stays hotel-only at EUR 120", () => {
    expect(Object.fromEntries(nights("two-day-star-wars-desert-oases"))).toEqual({ hotel: 120 });
  });
  it("PDF-15 the unidentified 'Shah' reduction is not applied anywhere", () => {
    for (const t of tours) {
      for (const v of group(t)) {
        if (v.option === "camp") expect(v.priceRule.adultPrice, t.slug).not.toBe(120);
        if (v.option === "hotel") expect(v.priceRule.adultPrice, t.slug).not.toBe(100);
      }
    }
  });
});

describe("operator PDF: proposed or unresolved items keep their documented state", () => {
  it("PDF-23 the other two 8-day circuits are EUR 950, proposed (Q11)", () => {
    for (const slug of ["eight-day-deep-south-ksour-and-oases", "eight-day-roman-north-west-bizerte-dougga-sbeitla"]) {
      expect(fromStandard(tour(slug))).toBe(950);
      for (const v of group(tour(slug))) expect(v.priceRule.priceStatus, slug).toBe("proposed");
    }
  });
  it("PDF-27 3-day Grand Sahara has no operator price: proposed only (Q12)", () => {
    for (const v of [...group(tour("three-day-grand-sahara-tozeur-oases-circuit")), ...vip(tour("three-day-grand-sahara-tozeur-oases-circuit"))]) {
      expect(v.priceRule.priceStatus).toBe("proposed");
    }
  });
  it("PDF-28 the EUR 55 note for Tunis is not applied over EUR 50 (Q1)", () => {
    expect(standardIn(tour("tunis-medina-carthage-sidi-bou-said"), "tunis")).toBe(50);
  });
  it("PDF-29/PDF-30 no product is invented for the unmatched EUR 39 and EUR 80 routes (Q7, Q8)", () => {
    for (const t of tours) {
      for (const v of group(t)) {
        const title = `${t.title}`.toLowerCase();
        if (title.includes("hergla") && title.includes("kantaoui") && title.includes("medina")) {
          expect(v.priceRule.adultPrice, t.slug).not.toBe(39);
        }
      }
    }
    expect(tours.filter((t) => /circuit culturel/i.test(t.title))).toHaveLength(0);
  });
  it("PDF-31 Monastir private half day is EUR 49 per person, indicative (Q9)", () => {
    const t = tour("monastir-ribat-medina-half-day");
    const monastir = t.departureOptions
      .find((o) => o.citySlug === "monastir")!
      .variants.find((v) => v.tourType === "private")!;
    expect(monastir.priceRule.adultPrice).toBe(49);
    expect(monastir.priceRule.basis).toBe("per-person");
    expect(monastir.priceRule.priceStatus).toBe("proposed");
  });
  // Kept after the PDF, then taken out of the starting offer on 2026-12-21 (startingOffer.test.ts).
  it("PDF-03 the page-1 activity list has left the starting offer", () => {
    for (const slug of [
      "mediterranean-watersports-jetski-parasail-bay",
      "mahdia-traditional-fishing-cove-swim",
      "coastal-horseback-riding",
      "camel-caravan-sunset-experience",
      "sahel-buggy-offroad-olive-safari",
      "sahel-olive-groves-quad-safari",
    ]) {
      expect(bySlug.has(slug), slug).toBe(false);
    }
  });
});

describe("operator PDF: removed products stay removed", () => {
  for (const [id, slug] of Object.entries(REMOVED)) {
    it(`${id} ${slug} is absent from every data file and locale overlay`, () => {
      expect(bySlug.has(slug)).toBe(false);
      const files = [
        "data/excursions.json",
        "data/routes.json",
        "data/collections.json",
        "data/packages.json",
        ...overlayFiles("excursions"),
        ...overlayFiles("collections"),
      ];
      for (const file of files) expect(readFileSync(path.join(root, file), "utf8"), file).not.toContain(slug);
    });
  }
});

describe("operator PDF: removed boat products are not advertised (PDF-02, PDF-05)", () => {
  // Catamaran sailing and the private yacht charter were removed. Copy may still
  // describe boats moored in a marina, but must not offer those products.
  const OFFERS = /catamaran|katamaran|catamarano|katamaran|yacht charter|boat charter|czarter|charter de yacht|yachtcharter|noleggio (?:di )?yacht|čarter/i;
  const walk = (dir: string, out: string[] = []): string[] => {
    for (const name of readdirSync(path.join(root, dir))) {
      const rel = path.join(dir, name);
      if (name === "__tests__" || name === "node_modules") continue;
      if (statSync(path.join(root, rel)).isDirectory()) walk(rel, out);
      else if (/\.(tsx?|json)$/.test(name)) out.push(rel);
    }
    return out;
  };
  const files = [
    ...walk("src"),
    "data/destinations.json",
    "data/collections.json",
    "data/attractions.json",
    "data/excursions.json",
    "data/packages.json",
    "data/routes.json",
    "data/countries.json",
    ...walk("data/i18n").filter((f) => !/media\.|text\./.test(f) || /text\./.test(f)),
  ].filter((f) => !/media|tours-sans-soucis\.pl\.json/.test(f));

  /** Translations of the supplier listings, which keep their own catamaran trip (t869617). */
  const supplierCatalogue = readFileSync(path.join(root, "data/tours-sans-soucis.json"), "utf8");
  const dataSource: Record<string, { en: string }> = JSON.parse(readFileSync(path.join(root, "i18n/source.data.json"), "utf8"));
  const withoutSupplierTexts = (file: string, text: string) =>
    /text\.\w+\.json$/.test(file)
      ? Object.entries(JSON.parse(text) as Record<string, string>)
          .filter(([id]) => !supplierCatalogue.includes(JSON.stringify(dataSource[id]?.en)))
          .map(([, value]) => value)
          .join("\n")
      : text;

  it("no excursion or circuit offers a withdrawn activity as an extra", () => {
    const removed = /(?:optional|can (?:be|I) add(?:ed)?|available|extra).*(?:camel|quad|buggy|horse|jet.?ski|parasail)|(?:camel|quad|buggy|horse|jet.?ski|parasail).*(?:optional|can be added|available)|camel caravan/i;
    const questions = new Map(
      (readJson("data/excursions.json") as { slug: string; faqs?: { question: string }[] }[]).map((t) => [t.slug, (t.faqs ?? []).map((f) => f.question)]),
    );
    for (const t of tours) {
      if (t.slug === "three-day-sahara-camel-bivouac-trek") continue;
      const lines = [...t.excluded, ...t.goodToKnow, ...t.highlights, ...(questions.get(t.slug) ?? []), ...t.checkpoints.map((c) => c.expandableNotes ?? "")];
      expect(lines.filter((line) => removed.test(line)), t.slug).toEqual([]);
    }
  });

  it("the contracted catalogue does not offer catamarans or yacht charters", () => {
    for (const file of files) {
      const text = withoutSupplierTexts(file, readFileSync(path.join(root, file), "utf8")).replace(/activity-catamaran-sailing|activity-private-yacht/g, "");
      const match = OFFERS.exec(text);
      expect(match ? `${file}: …${text.slice(Math.max(0, match.index - 60), match.index + 60)}…` : null).toBeNull();
    }
  });
});

describe("operator PDF: packages (PDF-01, PDF-33)", () => {
  it("keep the mainland and Djerba packages on offer discounted 5-10%, computed from the actual prices", () => {
    // The two family packages are withdrawn: they lost the camel caravan.
    expect(PACKAGES).toHaveLength(13);
    for (const pkg of PACKAGES) {
      const discount = pkg.discount;
      if (discount.type !== "percent") throw new Error(`${pkg.slug}: expected a percent discount`);
      expect(discount.value).toBeGreaterThanOrEqual(5);
      expect(discount.value).toBeLessThanOrEqual(10);
      const quote = quotePackage(pkg, bySlug, "monastir", "standard");
      if (!quote) continue;
      const sum = pkg.tours.reduce((total, slug) => total + (standardIn(tour(slug), "monastir") ?? 0), 0);
      expect(quote.combined, pkg.slug).toBe(sum);
      expect(quote.price, pkg.slug).toBe(quote.combined - quote.saving);
      const pct = (quote.saving / quote.combined) * 100;
      expect(pct, pkg.slug).toBeGreaterThan(discount.value - 1);
      expect(pct, pkg.slug).toBeLessThan(discount.value + 1);
    }
  });
});
