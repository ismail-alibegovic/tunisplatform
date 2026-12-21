import { describe, expect, it } from "vitest";
import { evaluateCatalogue } from "@/components/tours/catalogueEngine";
import {
  parseInitialCatalogueFilters,
  serializeCatalogueFilters,
} from "@/components/tours/catalogueFilters";
import { getAttractions } from "@/lib/data";
import { isBackBy, parseClock } from "@/lib/dayline";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getGuideTopics } from "@/lib/i18n/guideContent";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { getPlaceIds, recommendTours } from "@/lib/recommend";
import { HIDDEN_GEM_PLACES, HIDDEN_GEM_TOURS, THEMES } from "@/lib/themes";
import { toTourIndex } from "@/lib/tourIndex";
import { DEPARTURE_HUB_SLUGS } from "@/types/domain";

const catalog = await getLocalizedCatalogService("en");
const tours = catalog.getAllTours();
const index = toTourIndex(tours);
const places = Object.fromEntries(tours.map((t) => [t.slug, getPlaceIds(t)]));

const search = (query: Record<string, string>) =>
  evaluateCatalogue(index, parseInitialCatalogueFilters(query), "duration", "en")
    .availableTours;

describe("back at the hotel by", () => {
  it("compares the listed return time and never matches a two-day trip", () => {
    const day = { departureTime: "08:00", returnTime: "14:00", durationDays: 1, durationHours: 6 };
    expect(isBackBy(day, "14")).toBe(true);
    expect(isBackBy({ ...day, returnTime: "14:05" }, "14")).toBe(false);
    expect(isBackBy({ ...day, returnTime: "13:00" }, "lunch")).toBe(true);
    expect(isBackBy({ ...day, durationDays: 2 }, "19")).toBe(false);
    expect(isBackBy({ ...day, durationDays: 2 }, "any")).toBe(true);
  });

  for (const city of DEPARTURE_HUB_SLUGS) {
    it(`finds only trips back in time for ${city}`, () => {
      const limits = [["lunch", 13], ["14", 14], ["17", 17], ["19", 19]] as const;
      let previous = 0;
      for (const [backBy, hour] of limits) {
        const found = search({ city, backBy });
        for (const { tour } of found) {
          const full = tours.find((t) => t.slug === tour.slug)!;
          const { schedule } = full.departureOptions.find((o) => o.citySlug === city)!;
          expect(full.durationDays).toBe(1);
          expect(parseClock(schedule.returnTime)!).toBeLessThanOrEqual(hour * 60);
        }
        expect(found.length).toBeGreaterThanOrEqual(previous);
        previous = found.length;
      }
      // Djerba trips have no confirmed return time; the guide confirms the timings.
      if (city === "djerba") expect(previous).toBe(0);
      else expect(previous).toBeGreaterThan(0);
    });
  }

  it("combines with other filters and survives the link", () => {
    const query = { city: "monastir", backBy: "17", season: "summer", format: "vip" };
    const filters = parseInitialCatalogueFilters(query);
    const params = serializeCatalogueFilters(filters);
    expect(params.get("backBy")).toBe("17");
    expect(parseInitialCatalogueFilters(Object.fromEntries(params))).toEqual(filters);
    const narrow = search(query).map(({ tour }) => tour.slug);
    const wide = search({ city: "monastir", backBy: "17" }).map(({ tour }) => tour.slug);
    expect(wide).toEqual(expect.arrayContaining(narrow));
    expect(parseInitialCatalogueFilters({ backBy: "noon" }).returnBy).toBe("any");
  });
});

describe("themes", () => {
  it("lists every excursion that stops at a hidden gem, and no other", () => {
    const fromData = tours
      .filter((t) => places[t.slug].some((id) => (HIDDEN_GEM_PLACES as readonly string[]).includes(id)))
      .map((t) => t.slug);
    expect([...HIDDEN_GEM_TOURS].sort()).toEqual(fromData.sort());
  });

  it("calls only easy, short, family-friendly days perfect for families", () => {
    const found = search({ pick: "families" });
    expect(found.length).toBeGreaterThan(0);
    for (const { tour } of found) {
      expect(tour.familyFriendly).toBe(true);
      expect(tour.difficulty).toBe("easy");
      expect(tour.durationHours).toBeLessThanOrEqual(6);
    }
  });

  it("opens a list with results for every theme", () => {
    for (const { key, href } of THEMES) {
      const query = Object.fromEntries(new URL(href, "http://x").searchParams);
      expect(search(query).length, key).toBeGreaterThan(0);
    }
  });
});

describe("recommendations", () => {
  const base = tours.find((t) => t.slug === "el-jem-kairouan-monastir-heritage")!;

  it("suggests excursions from the same town, with a reason that is true", () => {
    for (const city of DEPARTURE_HUB_SLUGS) {
      const found = recommendTours(base, tours, { city }, places, 3);
      expect(found.length).toBeGreaterThan(0);
      for (const { tour, reasons } of found) {
        expect(tour.slug).not.toBe(base.slug);
        expect(tour.departureCitySlugs).toContain(city);
        for (const reason of reasons) {
          if (reason.kind !== "place") continue;
          expect(places[base.slug]).toContain(reason.placeId);
          expect(places[tour.slug]).toContain(reason.placeId);
        }
      }
    }
  });

  it("puts a trip that runs on the date ahead of one that does not", () => {
    const date = "2027-01-13";
    const found = recommendTours(base, tours, { city: "monastir", date }, places, 3);
    expect(found.every(({ reasons }) => reasons.some((r) => r.kind === "date"))).toBe(true);
  });
});

describe("Tunisia guide", () => {
  it("links only to places that exist and says the same in both languages", async () => {
    const ids = new Set((await getAttractions()).map(({ id }) => id));
    const en = getGuideTopics("en");
    const pl = getGuideTopics("pl");
    expect(pl.map((t) => t.places)).toEqual(en.map((t) => t.places));
    for (const [i, topic] of en.entries()) {
      expect(pl[i].points.length).toBe(topic.points.length);
      for (const id of topic.places ?? []) expect(ids.has(id), id).toBe(true);
    }
  });
});

describe("discovery copy", () => {
  it("keeps the same placeholders in English and Polish", () => {
    const walk = (a: unknown, b: unknown, path: string) => {
      if (typeof a === "string") {
        const holes = (text: string) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();
        expect(holes(b as string), path).toEqual(holes(a));
        return;
      }
      for (const key of Object.keys(a as object)) {
        walk((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], `${path}.${key}`);
      }
    };
    walk(getDiscoverCopy("en"), getDiscoverCopy("pl"), "copy");
  });
});
