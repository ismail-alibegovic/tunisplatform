import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { resolveBookingDisplayData } from "@/components/booking/bookingDisplay";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { pricePlan } from "@/lib/packages";
import { calculateBookingPrice } from "@/lib/pricing";
import { createPlanDocument } from "@/lib/planDocument";
import type { TripPlan } from "@/lib/tripPlan";
import type { Booking, TourPriceRule } from "@/types/domain";

const rule: TourPriceRule = {
  id: "r", basis: "per-person", currency: "EUR", adultPrice: 58, childPrice: 29, childMaxAge: 12,
  minParticipants: 1, maxParticipants: 30, depositPercentage: 30,
};
const allTours = (await getLocalizedCatalogService("en")).getAllTours();
const total = (input: object) => calculateBookingPrice({ priceRule: rule, adults: 2, ...input }).total;

describe("children up to and including 12 pay half", () => {
  it("prices them without waiting for a quote", () => {
    expect(total({ children: 2, childAges: [0, 12] })).toBe(174);
    expect(total({ children: 1, childAges: [13] })).toBe(174);
    expect(total({ children: 1 })).toBe(145);
  });

  it("gives babies saved as infants the same half price", () => {
    expect(total({ infants: 1 })).toBe(145);
  });

  it("holds for every priced option in the catalogue, with no lower age", () => {
    const wrong = allTours.flatMap((tour) =>
      tour.departureOptions.flatMap((o) => o.variants).flatMap(({ id, priceRule: r }) =>
        (r.adultPrice ? r.childPrice === r.adultPrice / 2 : r.childPrice === null) && !("freeUnderAge" in r)
          ? []
          : [`${tour.slug} ${id} ${r.adultPrice}/${r.childPrice}`]),
    );
    expect(wrong).toEqual([]);
  });

  it("counts children at half in a plan's party price", () => {
    const tours = new Map(allTours.map((t) => [t.slug, t]));
    const plan = pricePlan({
      trips: [{ id: "a", slug: "el-jem-kairouan-day", city: "monastir" }],
      tours, tier: "standard", adults: 2, children: 1,
    });
    expect(plan.perPerson).toBe(45);
    expect(plan.party).toBe(112.5);
  });

  it("nowhere tells the guest that child rates come later", () => {
    const later =
      /child rates? (are|is|with|not|will|and)|child prices with|rate with (your|the) quote|ceny dla dzieci (organizator|nie|w wycenie)|cena (potwierdzana )?w wycenie/i;
    const src = path.join(process.cwd(), "src");
    const hits = readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file) && !file.includes("__tests__"))
      .flatMap((file) =>
        readFileSync(path.join(src, file), "utf8")
          .split("\n")
          .flatMap((line, i) => (later.test(line) && !/^\s*(\/\/|\*)/.test(line) ? [`${file}:${i + 1}`] : [])),
      );
    expect(hits).toEqual([]);
  });
});

describe("a saved plan's document", () => {
  it("adds the children to the total", () => {
    const doc = createPlanDocument({
      plan: {
        start: "2027-03-10", end: "2027-03-12", city: "monastir", adults: 2, children: 1, tier: "standard",
        hotel: "", pickupId: "", trips: [{ slug: "el-jem-kairouan-day", date: "2027-03-10", city: "monastir" }],
        places: [], freeDates: [],
      } as unknown as TripPlan,
      name: "", tours: allTours, locale: "en", today: "2027-03-01", placeNames: {},
    } as unknown as Parameters<typeof createPlanDocument>[0]);
    expect(doc.total?.amount).toBe("€112.50");
  });
});

describe("demo bookings saved before children had a price", () => {
  it("keep their own total and do not gain a child row that does not add up", () => {
    const tour = allTours.find((t) => t.slug === "el-jem-kairouan-day")!;
    const option = tour.departureOptions.find((o) => o.citySlug === "monastir")!;
    const variant = option.variants.find((v) => v.tourType === "group")!;
    const booking = {
      tourTitle: tour.title, variantTitle: variant.title, tourType: "group", variantId: variant.id,
      departureCitySlug: "monastir", date: "2026-12-30", adults: 2, children: 1, infants: 0, status: "confirmed",
      payment: { mode: "full", status: "simulated", depositPercentage: 30 },
      pricingSummary: { isOnRequest: false, basis: "per-person", baseTotal: 90, total: 90 },
    } as unknown as Booking;
    const shown = resolveBookingDisplayData(booking, "en", tour);
    expect(shown.adultSubtotal).toBe(90);
    expect(shown.childSubtotal).toBeNull();
  });
});
