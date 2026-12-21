import { readFile } from "node:fs/promises";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  detectDayOverloads,
  detectFarApart,
  type BuilderAttraction,
} from "@/components/trip-builder/tripBuilderTypes";
import { getAttractions } from "@/lib/data";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { createPlanDocument, planToText } from "@/lib/planDocument";
import { addToPlan, lateReturnMorning, nextOpenDate, placeNewTrip } from "@/lib/planEdit";
import { createPlanPdf, toPrintable } from "@/lib/planPdf";
import {
  getCompareTourSlugs,
  getRecentTourSlugs,
  getSavedPlans,
  getStay,
  getTripDraft,
  MAX_COMPARE_TOURS,
  MAX_RECENT_TOURS,
  MAX_SAVED_PLANS,
  saveTripDraft,
  setCompareTourSlugs,
  setRecentTourSlugs,
  setSavedPlans,
  setStay,
} from "@/lib/storage";
import { decodePlan, encodePlan, type TripPlan } from "@/lib/tripPlan";

const PLAN: TripPlan = {
  start: "2027-05-03",
  end: "2027-05-08",
  city: "monastir",
  adults: 2,
  children: 1,
  tier: "standard",
  hotel: "Hotel Secret",
  pickupId: "",
  trips: [
    { slug: "el-jem-kairouan-monastir-heritage", date: "2027-05-04", city: "monastir" },
    { slug: "two-day-sahara-express", date: "2027-05-06", city: "sousse" },
  ],
  places: [{ id: "hergla", date: "2027-05-05" }],
  freeDates: ["2027-05-03"],
};
const en = await getLocalizedCatalogService("en");
const pl = await getLocalizedCatalogService("pl");
const attractions = await getAttractions();
const names = (locale: "en" | "pl") =>
  Object.fromEntries(attractions.map((a) => [a.id, a[locale].name]));
const documentFor = (locale: "en" | "pl", plan = PLAN) =>
  createPlanDocument({
    plan,
    name: locale === "pl" ? "Majówka w Tunezji" : "May week",
    tours: (locale === "pl" ? pl : en).getAllTours(),
    placeNames: names(locale),
    locale,
    today: "2026-12-14",
  });

describe("shared plan links", () => {
  it("brings back the same plan, without the hotel", () => {
    const params = encodePlan(PLAN);
    expect(params.toString()).not.toMatch(/secret/i);
    expect(decodePlan(new URLSearchParams(params.toString()))).toEqual({
      ...PLAN,
      hotel: "",
    });
  });

  it("still works when something sits before the first day", () => {
    const early = { ...PLAN, start: "2027-05-05", freeDates: [] };
    expect(decodePlan(encodePlan(early))?.trips).toEqual(PLAN.trips);
  });

  it("refuses broken links instead of opening a broken plan", () => {
    const broken = (change: Record<string, string>) => {
      const params = encodePlan(PLAN);
      for (const [key, value] of Object.entries(change)) params.set(key, value);
      return decodePlan(params);
    };
    expect(broken({ start: "2027-02-31" })).toBeNull();
    expect(broken({ city: "paris" })).toBeNull();
    expect(broken({ adults: "999" })).toBeNull();
    expect(broken({ trips: "<script>.1" })).toBeNull();
    expect(decodePlan(new URLSearchParams("tours=x"))).toBeNull();
  });
});

describe("adding to a plan in progress", () => {
  const bySlug = new Map(en.getAllTours().map((t) => [t.slug, t]));

  it("keeps what is there, adds nothing twice and leaves free days alone", () => {
    const next = addToPlan(
      { ...PLAN, freeDates: ["2027-05-08"] },
      {
        trips: [
          { slug: "two-day-sahara-express", city: "monastir" },
          { slug: "monastir-ribat-medina-half-day", city: "monastir" },
        ],
        placeIds: ["hergla", "dougga"],
      },
      bySlug,
    );
    expect(next.trips.slice(0, 2)).toEqual(PLAN.trips);
    expect(next.trips).toHaveLength(3);
    expect(next.trips[2].date > "2027-05-08").toBe(true);
    expect(next.end >= next.trips[2].date).toBe(true);
    expect(next.places.map((p) => p.id)).toEqual(["hergla", "dougga"]);
    expect(next.places[1].date).toBe("2027-05-03");
  });
});

describe("finding a day for a trip", () => {
  const trip = (slug: string) => en.getAllTours().find((t) => t.slug === slug)!;
  const now = new Date("2026-12-15T09:00:00");

  it("takes the first day asked for when the trip runs that day", () => {
    // 22 December 2026 is a Tuesday; both excursions leave on Tuesdays.
    for (const slug of ["el-jem-kairouan-monastir-heritage", "two-day-sahara-express"]) {
      expect(nextOpenDate(trip(slug), "monastir", "2026-12-22", [], now)).toBe("2026-12-22");
    }
  });

  it("steps over days another trip has taken", () => {
    expect(
      nextOpenDate(trip("two-day-sahara-express"), "monastir", "2026-12-22", ["2026-12-22"], now),
    ).toBe("2026-12-24");
  });

  it("never puts an early departure on the morning after a late desert return", () => {
    // The Sahara Express is back at 19:30 on day 2; Ksar Ghilane leaves at 06:45.
    const express = trip("two-day-sahara-express");
    const morning = lateReturnMorning(express, "monastir", "2026-12-22");
    expect(morning).toBe("2026-12-24");
    expect(lateReturnMorning(trip("monastir-ribat-medina-half-day"), "monastir", "2026-12-22")).toBeNull();
    const taken = ["2026-12-22", "2026-12-23"];
    expect(
      nextOpenDate(trip("two-day-ksar-ghilane-matmata"), "monastir", "2026-12-24", taken, now, [morning!]),
    ).not.toBe("2026-12-24");
    // A late-morning trip may still take that day.
    expect(
      nextOpenDate(trip("monastir-ribat-medina-half-day"), "monastir", "2026-12-24", taken, now, [morning!]),
    ).toBe("2026-12-24");
    const placed = placeNewTrip(
      trip("two-day-ksar-ghilane-matmata"),
      "monastir",
      { start: "2026-12-24", end: "2027-01-05" },
      taken,
      now,
      [morning!],
    );
    expect(placed.date).not.toBe("2026-12-24");
  });

  it("still keeps the booking notice", () => {
    const today = "2026-12-15";
    expect(
      nextOpenDate(trip("two-day-sahara-express"), "monastir", today, [], now) > today,
    ).toBe(true);
  });
});

describe("plan checks", () => {
  const place = (id: string): BuilderAttraction => {
    const source = attractions.find((a) => a.id === id)!;
    return {
      ...source,
      name: source.en.name,
      description: "",
      photo: { src: "", alt: "" },
      matchingTourSlugs: [],
    };
  };
  const byId = new Map(["dougga", "tozeur", "hergla", "takrouna"].map((id) => [id, place(id)]));
  const item = (attractionId: string, assignedDate: string) => ({
    id: attractionId,
    attractionId,
    assignedDate,
  });

  it("warns about places too far apart for one day", () => {
    const day = "2027-05-03";
    const [found] = detectFarApart([item("dougga", day), item("tozeur", day)], byId);
    expect(found.km).toBeGreaterThan(200);
    expect(detectFarApart([item("hergla", day), item("takrouna", day)], byId)).toEqual([]);
    expect(
      detectFarApart([item("dougga", day), item("tozeur", "2027-05-04")], byId),
    ).toEqual([]);
  });

  it("never suggests moving something to a day kept free", () => {
    const dates = ["2027-05-03", "2027-05-04", "2027-05-05"];
    const ids = [...byId.keys()];
    const run = (keepFree: string[]) =>
      detectDayOverloads({
        sortedDates: dates,
        excursions: [],
        attractions: ids.map((id) => item(id, dates[0])),
        tourBySlug: new Map(),
        attractionById: byId,
        keepFree,
      })[0].suggestedFreeDate;
    expect(run([])).toBe("2027-05-04");
    expect(run(["2027-05-04"])).toBe("2027-05-05");
  });
});

describe("plan document", () => {
  it("adds up the same prices as booking and calls them estimates", () => {
    const doc = documentFor("en");
    // 49 and 120 (Sahara Express, hotel night) per adult; the child rate is left to the quote.
    expect(doc.prices.map((p) => p.amount)).toEqual(["€98", "€240"]);
    expect(doc.total?.amount).toBe("€338");
    expect(doc.total?.note).toMatch(/Child rates are confirmed with your quote/);
    const text = planToText(doc);
    expect(text).toMatch(/Nothing here is booked/);
    expect(text).toMatch(/estimates until the operator confirms/);
    expect(text).not.toMatch(/confirmed booking|booking confirmed/i);
    expect(doc.days.map((d) => d.entries[0].title)).toContain("Free day");
    expect(doc.days[4].entries[0].detail).toBe("continues");
  });

  it("takes a package discount off once and leaves an unconfirmed pickup to the guide", () => {
    const doc = createPlanDocument({
      plan: { ...PLAN, adults: 4, children: 0, hotel: "Habib", package: "essential-tunisia", trips: [{ slug: "two-day-sahara-express", date: "2027-05-06", city: "monastir", option: "camp" }] },
      name: "x", tours: en.getAllTours(), placeNames: names("en"), locale: "en", today: "2026-12-14", packageDiscount: 21,
    });
    expect(doc.prices.map((p) => p.amount)).toEqual(["€560", "-€84"]);
    expect(doc.total?.amount).toBe("€476");
    expect(doc.total?.note).toMatch(/pending operator approval/);
    expect(planToText(doc)).not.toContain("Planned pickup");
    expect(toPrintable(planToText(doc))).toContain("-€84");
  });

  it("is fully Polish in Polish", () => {
    const text = planToText(documentFor("pl"));
    expect(text).toMatch(/Nic nie zostało zarezerwowane/);
    expect(text).not.toMatch(/\b(Dates|Travellers|Free day|Estimated)\b/);
  });

  it("leaves a price on request out of the total and says so", () => {
    const onRequest = en
      .getAllTours()
      .map((t) => t.slug)
      .map((slug) =>
        documentFor("en", {
          ...PLAN,
          trips: [...PLAN.trips, { slug, date: "2027-05-08", city: "monastir" }],
        }),
      )
      .find((doc) => doc.prices[2].amount === "price on request");
    expect(onRequest?.total?.amount).toBe("€338");
    expect(onRequest?.total?.note).toMatch(/not in this total/);
  });

  it("prints only characters the embedded fonts have", () => {
    for (const locale of ["en", "pl"] as const) {
      const tours = (locale === "pl" ? pl : en).getAllTours();
      for (const tour of tours) {
        const doc = documentFor(locale, {
          ...PLAN,
          trips: [{ slug: tour.slug, date: "2027-05-04", city: tour.primaryDepartureCity }],
        });
        const text = [planToText(doc), ...doc.notes].join("\n");
        expect(toPrintable(text), `${locale} ${tour.slug}`).toBe(
          text.replace(/[\u00a0\u202f]/g, " "),
        );
      }
    }
  });

  it("replaces letters the fonts lack instead of cutting the line", () => {
    expect(toPrintable({ name: "فندق Łódź 🏖 ok" })).toEqual({
      name: "???? Łódź ? ok",
    });
  });

  it("makes a PDF with the site's fonts in both languages", async () => {
    for (const locale of ["en", "pl"] as const) {
      const pdf = await createPlanPdf(documentFor(locale), (file) =>
        readFile(`public/fonts/${file}`, "base64"),
      );
      const bytes = Buffer.from(pdf.output("arraybuffer"));
      expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
      expect(Object.keys(pdf.getFontList())).toEqual(
        expect.arrayContaining(["Manrope", "Instrument"]),
      );
      expect(pdf.getNumberOfPages()).toBeLessThanOrEqual(3);
      if (process.env.PDF_OUT) {
        const { writeFile } = await import("node:fs/promises");
        await writeFile(`${process.env.PDF_OUT}/plan-${locale}.pdf`, bytes);
      }
    }
  });
});

describe("what this device remembers", () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => void data.set(key, value),
        removeItem: (key: string) => void data.delete(key),
      },
    });
    vi.stubGlobal("localStorage", window.localStorage);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps lists short and free of repeats", () => {
    const many = Array.from({ length: 30 }, (_, i) => `tour-${i}`);
    setRecentTourSlugs(["tour-1", ...many]);
    expect(getRecentTourSlugs()).toHaveLength(MAX_RECENT_TOURS);
    expect(getRecentTourSlugs().filter((s) => s === "tour-1")).toHaveLength(1);
    setCompareTourSlugs(many);
    expect(getCompareTourSlugs()).toHaveLength(MAX_COMPARE_TOURS);
  });

  it("stores the stay, the draft and saved plans, and ignores damaged ones", () => {
    setStay({ pickupId: "zone", hotel: "My hotel" });
    expect(getStay()).toEqual({ pickupId: "zone", hotel: "My hotel" });
    saveTripDraft(PLAN);
    expect(getTripDraft()).toEqual(PLAN);
    saveTripDraft({ ...PLAN, start: "not a date" });
    expect(getTripDraft()).toBeNull();
    const saved = { ...PLAN, id: "a", name: "A", savedAt: "2026-12-14" };
    setSavedPlans(
      Array.from({ length: 14 }, (_, i) => ({ ...saved, id: String(i) })),
    );
    expect(getSavedPlans()).toHaveLength(MAX_SAVED_PLANS);
  });
});

describe("placing a new excursion", () => {
  const trip = (slug: string) => en.getAllTours().find((t) => t.slug === slug)!;
  const now = new Date("2026-12-15T09:00:00");
  const range = { start: "2026-12-22", end: "2026-12-27" };

  it("uses the first day of the holiday it runs on, around what is planned", () => {
    const placed = placeNewTrip(trip("two-day-sahara-express"), "monastir", range, ["2026-12-22"], now);
    expect(placed.kind).toBe("in-range");
    expect(placed.date > "2026-12-22").toBe(true);
    // Both days of the two-day trip are free and inside the holiday.
    expect(placed.date <= "2026-12-26").toBe(true);
  });

  it("never lets a multi-day trip run past the last day, and says so instead", () => {
    const busy = ["2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26"];
    const placed = placeNewTrip(trip("two-day-sahara-express"), "monastir", range, busy, now);
    expect(placed.kind).toBe("after-range");
    expect(placed.date > range.end).toBe(true);
  });

  it("leaves from a town that runs it when the guest's town does not", () => {
    const tour = trip("el-jem-kairouan-monastir-heritage");
    const elsewhere = (["monastir", "sousse", "port-el-kantaoui", "mahdia", "hammamet", "tunis"] as const).find(
      (city) => !tour.departureCitySlugs.includes(city),
    );
    if (!elsewhere) return; // runs from every town
    const placed = placeNewTrip(tour, elsewhere, range, [], now);
    expect(tour.departureCitySlugs).toContain(placed.city);
  });
});

describe("alternatives offered for a clash", () => {
  it("are the same length and the same kind of day or the same places", async () => {
    const { isRelatedAlternative } = await import("@/lib/availability");
    const tours = en.getAllTours();
    const heritage = tours.find((t) => t.slug === "el-jem-kairouan-monastir-heritage")!;
    const jetski = tours.find((t) => t.slug === "mediterranean-watersports-jetski-parasail-bay")!;
    expect(isRelatedAlternative(heritage, jetski)).toBe(false);
    for (const candidate of tours.filter((t) => isRelatedAlternative(heritage, t))) {
      expect(candidate.durationDays).toBe(heritage.durationDays);
    }
  });
});

describe("naming the days of a plan", () => {
  it("tells arrival, departure, multi-day, excursion, free and out-of-stay days apart", async () => {
    const { getDayKind } = await import("@/components/trip-builder/VisualTripReview");
    const stay = { start: "2026-12-22", end: "2026-12-27" };
    const none = { excursions: [], attractions: [] };
    const tour = (durationDays: number) =>
      ({ excursions: [{ tour: { durationDays }, tourDay: 1 }], attractions: [] }) as { excursions: never[]; attractions: never[] };
    expect(getDayKind({ date: "2026-12-22", ...none }, stay, [])).toBe("arrival");
    expect(getDayKind({ date: "2026-12-27", ...none }, stay, [])).toBe("departure");
    expect(getDayKind({ date: "2026-12-24", ...none }, stay, ["2026-12-24"])).toBe("free");
    expect(getDayKind({ date: "2026-12-24", ...none }, stay, [])).toBe("open");
    expect(getDayKind({ date: "2026-12-24", ...tour(2) }, stay, [])).toBe("multi-day");
    expect(getDayKind({ date: "2026-12-24", ...tour(1) }, stay, [])).toBe("excursion");
    expect(getDayKind({ date: "2026-12-29", ...tour(1) }, stay, [])).toBe("outside");
  });
});
