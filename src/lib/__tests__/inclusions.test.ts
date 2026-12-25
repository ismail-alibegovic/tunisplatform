import { describe, expect, it } from "vitest";
import excursionsJson from "../../../data/excursions.json";
import supplierJson from "../../../data/tours-sans-soucis.json";
import rulesJson from "../../../data/package-inclusions.json";
import { resolveTourAndSelection } from "@/components/checkout/checkoutSession";
import { ACTIVE_LOCALES } from "@/config/locales";
import { getCircuitPlan, planForTier } from "@/lib/circuitPlan";
import { inclusionsFor, toVipFaqs, toVipTour, toVipTours, withInclusions } from "@/lib/inclusions";
import { getLocalizedCircuits, getLocalizedTourFaqs, getLocalizedTours } from "@/lib/localizeData";
import { TourSchema, type Tour } from "@/types/domain";

const tours = excursionsJson.map((tour) => TourSchema.parse(tour)) as Tour[];
// The supplier's ready-made offers: one package each, shown as the supplier states them.
const supplier = supplierJson.map((tour) => TourSchema.parse(tour)) as Tour[];
const TRANSFER = "djerba-airport-to-hotel-transfer-t1135058";

// The client's exceptions, written out here so that a change to the data file
// has to be made twice, on purpose.
const LUNCH_IN_STANDARD = [
  "bou-argoub-cap-bon-wine-barbecue-day",
  "family-pirate-ship-calm-water-snorkeling",
  "kuriat-islands-sea-escape",
  "market-to-table-tunisian-home-cooking-class",
  "sahel-pirate-boat-coastal-cruise",
];
const TICKETS_IN_STANDARD = [
  "djerba-crocodile-park-heritage-museum",
  "friguia-animal-park-family-safari",
];
// Museums outside the programme: a visitor who adds one pays for it on site.
const OPTIONAL_MUSEUM = [
  "sahel-tricity-monastir-sousse-kantaoui",
  "tunis-medina-carthage-sidi-bou-said",
];

describe("supplier offers", () => {
  it("name every offer sold as Standard, and leave VIP offers to the VIP rule", () => {
    const listed = supplier
      .filter(({ tourTypes, slug }) => tourTypes.includes("group") || slug === TRANSFER)
      .map(({ slug }) => slug);
    expect(Object.keys(rulesJson.supplierOffers).sort()).toEqual(listed.sort());
    for (const { slug, tourTypes } of supplier) {
      expect(tourTypes, slug).toHaveLength(1);
      if (tourTypes[0] !== "private" || slug === TRANSFER) continue;
      expect(inclusionsFor(slug, "vip"), slug).toEqual({ lunch: "included", tickets: "included" });
    }
  });

  it("say what the supplier's own lists say", () => {
    const meal = /\blunch|all meals|the meal you cook|seafood menu/i;
    const ticket = /\bentry\b/i;
    for (const { slug, included, excluded } of supplier) {
      const offer = (rulesJson.supplierOffers as Record<string, { lunch: string; tickets: string }>)[slug];
      if (!offer) continue;
      expect(offer.lunch === "included", `${slug} lunch`).toBe(included.some((line) => meal.test(line)));
      expect(offer.tickets === "included", `${slug} tickets`).toBe(included.some((line) => ticket.test(line)));
      expect(offer.tickets === "not-included", `${slug} tickets`).toBe(excluded.some((line) => ticket.test(line)));
    }
  });
});

describe("package rule", () => {
  it("only names excursions that exist", () => {
    const slugs = new Set([...tours, ...supplier].map(({ slug }) => slug));
    const named = [
      ...rulesJson.standardKeeps.lunch,
      ...rulesJson.standardKeeps.tickets,
      ...rulesJson.noTicketedSites,
      ...rulesJson.namedInText.lunch,
      ...rulesJson.namedInText.tickets,
    ];
    expect(named.filter((slug) => !slugs.has(slug))).toEqual([]);
  });

  it("gives Standard neither lunch nor tickets, except where the client keeps them", () => {
    for (const { slug } of tours) {
      const { lunch, tickets } = inclusionsFor(slug, "standard");
      expect(lunch, slug).toBe(LUNCH_IN_STANDARD.includes(slug) ? "included" : "not-included");
      if (TICKETS_IN_STANDARD.includes(slug)) expect(tickets, slug).toBe("included");
      else expect(tickets, slug).not.toBe("included");
    }
  });

  it("gives VIP lunch, and tickets wherever a site needs one", () => {
    for (const { slug } of tours) {
      const { lunch, tickets } = inclusionsFor(slug, "vip");
      expect(lunch, slug).toBe("included");
      expect(tickets, slug).toBe(rulesJson.noTicketedSites.includes(slug) ? "not-needed" : "included");
    }
  });
});

const LUNCH = /\blunch|\bobiad|(?<!petits?-)déjeuner|mittagessen|\bpranz|\bruč(ak|k)/i;
const TICKET = /\b(entrance|entry|entries)\b|bilet|wstęp|billet|\bentrées?\b|eintritt|bigliett|\bingress|\bulaz/i;

describe.each(ACTIVE_LOCALES)("lists in %s", (locale) => {
  it("say lunch and tickets once, on the right side, for every package", async () => {
    const all = [...(await getLocalizedTours(locale)), ...(await getLocalizedCircuits(locale))];
    expect(all).toHaveLength(tours.length + supplier.length);
    const wrong: string[] = [];
    for (const tour of all) {
      if (tour.slug in rulesJson.supplierOffers) continue;
      for (const [type, tier] of [["group", "standard"], ["private", "vip"]] as const) {
        if (!tour.tourTypes.includes(type)) continue;
        const rule = inclusionsFor(tour.slug, tier);
        const lists = withInclusions(tour, tier, locale);
        for (const [what, pattern] of [["lunch", LUNCH], ["tickets", TICKET]] as const) {
          const inside = lists.included.filter((line) => pattern.test(line));
          const outside = lists.excluded.filter((line) => pattern.test(line));
          const optional = what === "tickets" && OPTIONAL_MUSEUM.includes(tour.slug) ? 1 : 0;
          const ok =
            rule[what] === "included"
              ? inside.length > 0 && outside.length === optional
              : inside.length === 0 && (rule[what] === "not-needed" || outside.length > 0);
          if (!ok) wrong.push(`${tour.slug} ${tier} ${what}: in ${JSON.stringify(inside)} out ${JSON.stringify(outside)}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it("leave Standard out of everything a VIP page prints", async () => {
    const all = toVipTours([...(await getLocalizedTours(locale)), ...(await getLocalizedCircuits(locale))]);
    const wrong: string[] = [];
    for (const tour of all) {
      const printed = [
        tour.title,
        tour.summary,
        tour.editorialDescription,
        ...tour.highlights,
        ...tour.goodToKnow,
        ...Object.values(withInclusions(tour, "vip", locale)).flat(),
        ...tour.departureOptions.flatMap(({ variants }) =>
          variants.flatMap((v) => [v.title, v.description, v.priceRule.priceNote])),
        ...toVipFaqs(await getLocalizedTourFaqs(tour.slug, locale)).flatMap((f) => [f.question, f.answer]),
      ];
      wrong.push(...printed.filter((text) => /standard/i.test(text ?? "")).map((text) => `${tour.slug}: ${text}`));
    }
    expect(wrong).toEqual([]);
  });
});

describe("VIP section", () => {
  it("holds every excursion with a VIP package and nothing that is Standard", () => {
    const vip = toVipTours(tours);
    expect(vip.map(({ slug }) => slug).sort()).toEqual(
      tours.filter(({ tourTypes }) => tourTypes.includes("private")).map(({ slug }) => slug).sort(),
    );
    for (const tour of vip) {
      expect(tour.tourTypes).toEqual(["private"]);
      expect(tour.departureOptions.flatMap(({ variants }) => variants.map((v) => v.tourType))).not.toContain("group");
    }
  });

  it("keeps VIP prices as they are in the catalogue", () => {
    for (const tour of tours) {
      const vip = toVipTour(tour);
      for (const option of vip?.departureOptions ?? []) {
        const original = tour.departureOptions.find(({ citySlug }) => citySlug === option.citySlug)!;
        for (const variant of option.variants) {
          const { priceNote, ...price } = variant.priceRule;
          expect(priceNote).not.toMatch(/standard/i);
          expect(original.variants.find(({ id }) => id === variant.id)?.priceRule).toMatchObject(price);
        }
      }
    }
  });

  it("never resolves a Standard package in checkout, even when the address asks for one", () => {
    for (const tour of tours) {
      const option = tour.departureOptions.find(({ variants }) =>
        variants.some((v) => v.tourType === "group") && variants.some((v) => v.tourType === "private"));
      if (!option) continue;
      const standard = option.variants.find((v) => v.tourType === "group")!;
      const resolved = resolveTourAndSelection(tours, tour.slug, option.citySlug, standard.id, true);
      expect(resolved?.variant.tourType, tour.slug).toBe("private");
    }
  });
});

describe("circuits", () => {
  it("settle lunch and tickets per package, also in the day plan", async () => {
    for (const tour of await getLocalizedCircuits("en")) {
      if (tour.slug in rulesJson.supplierOffers) continue;
      const plan = getCircuitPlan(tour, "en");
      expect(planForTier(plan, tour.slug, "standard").days.map((d) => d.meals.lunch)).not.toContain("included");
      const vip = planForTier(plan, tour.slug, "vip").days.map((d) => d.meals.lunch);
      expect(vip, tour.slug).toContain("included");
      expect(vip).not.toContain("to-confirm");
      const none = rulesJson.noTicketedSites.includes(tour.slug);
      expect(inclusionsFor(tour.slug, "standard"), tour.slug).toEqual({ lunch: "not-included", tickets: none ? "not-needed" : "not-included" });
      expect(inclusionsFor(tour.slug, "vip"), tour.slug).toEqual({ lunch: "included", tickets: none ? "not-needed" : "included" });
    }
  });
});
