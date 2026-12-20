import { describe, expect, it } from "vitest";
import excursions from "../../../data/excursions.json";
import proposals from "../../../data/pricing-proposals.json";
import { DEPARTURE_HUBS } from "@/config/navigation";
import { unitPrice } from "@/lib/packages";
import { buildPriceListRows, datesBetween, departureDates, weekdayOf } from "@/lib/priceList";
import { TourSchema, type DepartureHubSlug, type Tour } from "@/types/domain";

const tours: Tour[] = (excursions as unknown as { tours?: unknown[] }).tours
  ? ((excursions as unknown as { tours: unknown[] }).tours.map((t) => TourSchema.parse(t)))
  : (excursions as unknown[]).map((t) => TourSchema.parse(t));
const rows = buildPriceListRows(tours);

describe("regional price list", () => {
  it("covers the six mainland towns only (no Djerba or Zarzis)", () => {
    const towns = new Set(rows.flatMap((row) => Object.keys(row.cities)));
    expect([...towns].sort()).toEqual(DEPARTURE_HUBS.map((hub) => hub.slug).sort());
    expect(towns.has("djerba" as never)).toBe(false);
    expect(towns.has("zarzis" as never)).toBe(false);
  });

  it("shows the same per-person prices as the booking engine, and never EUR 0", () => {
    for (const tour of tours) {
      const row = rows.find((r) => r.slug === tour.slug)!;
      for (const [city, entry] of Object.entries(row.cities)) {
        for (const tier of ["standard", "vip"] as const) {
          const prices = entry![tier];
          const engine = unitPrice(tour, city as never, tier);
          if (!prices || prices.from === null) {
            expect(engine).toBeNull();
            continue;
          }
          expect(prices.from).toBeGreaterThan(0);
          expect(prices.from).toBe(engine!.base);
          for (const option of prices.options) {
            expect(option.price).toBe(engine!.base + unitPrice(tour, city as never, tier, option.option)!.supplement);
          }
        }
      }
    }
  });

  it("prices VIP per person, never per vehicle", () => {
    for (const tour of tours) {
      for (const option of tour.departureOptions) {
        for (const variant of option.variants.filter((v) => v.tourType === "private")) {
          expect(["per-person", "on-request"]).toContain(variant.priceRule.basis);
        }
      }
    }
  });

  it("lists departure dates by the booking calendar rules", () => {
    const row = rows.find((r) => r.slug === "el-jem-kairouan-monastir-heritage")!;
    const entry = row.cities.monastir!;
    const dates = datesBetween("2027-03-01", "2027-03-14");
    expect(dates).toHaveLength(14);
    const running = departureDates(row, entry, dates, new Date(2027, 1, 1));
    expect(running.length).toBeGreaterThan(0);
    for (const date of running) expect(entry.availability.availableDaysOfWeek).toContain(weekdayOf(date));
    // Nothing in the past, nothing inside the notice period.
    expect(departureDates(row, entry, ["2027-02-01"], new Date(2027, 1, 1, 20))).toEqual([]);
  });

  it("caps the date range", () => {
    expect(datesBetween("2027-01-01", "2027-12-31", 31)).toHaveLength(31);
    expect(datesBetween("2027-01-05", "2027-01-01")).toEqual([]);
  });

  it("matches every competitive proposal to a product, town and current price on the list", () => {
    for (const p of proposals.proposals) {
      const row = rows.find((r) => r.slug === p.slug);
      expect(row, p.slug).toBeDefined();
      const prices = row!.cities[p.town as DepartureHubSlug]?.[p.tier as "standard" | "vip"];
      expect(prices, `${p.slug} ${p.town}`).toBeTruthy();
      const current = p.option ? prices!.options.find((o) => o.option === p.option)?.price : prices!.from;
      expect(current, `${p.slug} ${p.town} ${p.option}`).toBe(p.currentPrice);
    }
  });
});
